import React from 'react';
import { Table, TableStatus } from '../types/index.ts';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import { StatusBadge } from './ui/StatusBadge.tsx';
import { Users, Clock, PlusCircle, Eye, CheckCircle2 } from 'lucide-react';

interface TableCardProps {
  table: Table;
  onOpenOrder: (table: Table) => void;
  onViewOrder: (orderId: number) => void;
}

export const TableCard: React.FC<TableCardProps> = React.memo(
  ({ table, onOpenOrder, onViewOrder }) => {
    const { getTableStatus, getActiveOrder, updateOrderStatus, currentUser } = useRestaurant();
    const status: TableStatus = getTableStatus(table.id);
    const activeOrder = getActiveOrder(table.id);

    const getElapsedMinutes = () => {
      if (!activeOrder) return 0;
      const diffMs = Date.now() - new Date(activeOrder.createdAt).getTime();
      return Math.max(1, Math.floor(diffMs / (1000 * 60)));
    };

    const elapsed = getElapsedMinutes();
    const isOverdue = elapsed > 25 && status === 'Ocupada';

    return (
      <div
        className={`ml-card ml-card-interactive relative overflow-hidden p-6 flex flex-col justify-between transition-all ${
          status === 'Disponible'
            ? 'border-line hover:border-primary-vibrant/70'
            : isOverdue
            ? 'border-secondary bg-secondary-soft/75'
            : 'border-primary-border bg-primary-soft/40'
        }`}
      >
        {/* Franja superior semántica de estado */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-1.5 ${
            status === 'Disponible'
              ? 'bg-gradient-to-r from-success to-emerald-400'
              : isOverdue
              ? 'bg-gradient-to-r from-ink via-secondary to-primary-vibrant animate-pulse'
              : 'bg-gradient-to-r from-secondary to-primary-vibrant'
          }`}
        />
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-2xl font-semibold tracking-tight text-ink">
                  Mesa {table.tableNumber < 10 ? `0${table.tableNumber}` : table.tableNumber}
                </span>
                <StatusBadge status={status} size="sm" />
              </div>
              <div className="flex items-center gap-2 mt-2 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-secondary" />
                  {table.capacity || 4} personas
                </span>
                <span>·</span>
                <span>{table.area || 'Salón Principal'}</span>
              </div>
            </div>

            {status === 'Ocupada' && activeOrder && (
              <div className="text-right">
                <div className="text-[11px] font-medium text-ink-subtle">
                  #{activeOrder.id}
                </div>
                <div className="text-base font-bold text-primary mt-0.5 tabular-nums">
                  ${activeOrder.total.toLocaleString('es-CO')}
                </div>
              </div>
            )}
          </div>

          {status === 'Ocupada' && activeOrder ? (
            <div className="mt-5 pt-4 border-t border-line space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-ink-muted">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  <span className={isOverdue ? 'text-secondary font-semibold' : 'text-ink font-medium'}>
                    {elapsed} min en servicio
                  </span>
                </div>
                <StatusBadge status={activeOrder.status} size="sm" />
              </div>

              <div className="text-xs text-ink-muted truncate">
                <span className="text-ink font-medium">
                  {activeOrder.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-5 pt-4 border-t border-line flex items-center justify-between text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5 text-ink font-medium">
                <span className="w-2 h-2 rounded-full bg-success" />
                Disponible para asignar
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 pt-3">
          {status === 'Disponible' ? (
            <button
              onClick={() => onOpenOrder(table)}
              className="w-full py-2.5 px-4 rounded-xl text-white bg-primary hover:bg-primary-hover active:bg-primary-active font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Tomar Pedido</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onViewOrder(activeOrder!.id)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-surface hover:bg-surface-soft active:bg-surface-blush/40 border border-line-strong text-ink font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-secondary" />
                <span>Ver Comanda</span>
              </button>

              {activeOrder &&
                activeOrder.status === 'Listo' &&
                (currentUser?.role === 'mesero' || currentUser?.role === 'administrador') && (
                  <button
                    onClick={() => updateOrderStatus(activeOrder.id, 'Entregado')}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-success hover:bg-success-hover text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    title="Confirmar entrega de platos a los comensales"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Entregar</span>
                  </button>
                )}
            </div>
          )}
        </div>
      </div>
    );
  }
);
