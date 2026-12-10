import React, { useState, useMemo } from 'react';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import { Order, OrderStatus } from '../types/index.ts';
import { StatusBadge } from '../components/ui/StatusBadge.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { useDebounce } from '../hooks/useDebounce.ts';
import {
  ClipboardList,
  Search,
  CheckCircle2,
  Eye,
  X,
  FileText,
  Clock,
  Filter,
  Check,
  AlertTriangle,
} from 'lucide-react';

export const OrdersListView: React.FC = () => {
  const { orders, updateOrderStatus, currentUser } = useRestaurant();
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | 'Todos'>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedOrderId, setInspectedOrderId] = useState<number | null>(null);

  const inspectedOrder = orders.find((o) => o.id === inspectedOrderId);

  const debouncedSearch = useDebounce(searchQuery, 250);

  // Filter orders with memoization + debounced query
  const filteredOrders = useMemo(
    () =>
      orders.filter((order) => {
        if (selectedStatus !== 'Todos' && order.status !== selectedStatus) return false;
        if (debouncedSearch.trim()) {
          const q = debouncedSearch.toLowerCase();
          const matchId = String(order.id).includes(q);
          const matchTable =
            `mesa ${order.tableNumber}`.toLowerCase().includes(q) || String(order.tableNumber) === q;
          const matchWaiter = order.waiterName.toLowerCase().includes(q);
          const matchItem = order.items.some((i) => i.productName.toLowerCase().includes(q));
          return matchId || matchTable || matchWaiter || matchItem;
        }
        return true;
      }),
    [orders, selectedStatus, debouncedSearch]
  );

  const statuses: (OrderStatus | 'Todos')[] = [
    'Todos',
    'Pendiente',
    'En preparación',
    'Listo',
    'Entregado',
  ];

  const canDeliver = currentUser?.role === 'mesero' || currentUser?.role === 'administrador';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <PageHeader
        title="Gestión & Historial de Pedidos"
        subtitle="Auditoría de tickets, avance de entrega de platos listos y registro histórico."
        badge={`${orders.length} comandas`}
      />

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface p-4 rounded-2xl border border-line shadow-xs">
        {/* Status Tab Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {statuses.map((st) => {
            const count = st === 'Todos' ? orders.length : orders.filter((o) => o.status === st).length;
            const isActive = selectedStatus === st;
            return (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer border ${
                  isActive
                    ? 'bg-primary text-white border-transparent shadow-xs'
                    : 'bg-surface border-line text-ink-muted hover:bg-surface-soft hover:text-ink'
                }`}
              >
                <span>{st}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-surface-soft text-secondary'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[260px]">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por ticket, mesa o mesero..."
            className="ml-input w-full pl-10 pr-4 py-2 rounded-xl text-xs"
          />
        </div>
      </div>

      {/* Orders Table & Cards */}
      <div className="ml-table-shell">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-soft/75 border-b border-line text-[11px] font-bold text-ink-muted uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Ticket / Hora</th>
                <th className="py-3.5 px-4">Mesa</th>
                <th className="py-3.5 px-4">Mesero</th>
                <th className="py-3.5 px-4">Platos</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4">Estado</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-xs">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <EmptyState
                      icon={<ClipboardList className="w-7 h-7" />}
                      title="No se encontraron pedidos"
                      description="Pruebe con otros filtros o registre un nuevo pedido."
                    />
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const isReady = order.status === 'Listo';

                  return (
                    <tr
                      key={order.id}
                      className={`hover:bg-canvas transition-colors ${
                        isReady ? 'bg-success-soft/35' : ''
                      }`}
                    >
                      {/* Ticket ID & Time */}
                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-bold text-ink text-sm">#{order.id}</div>
                        <div className="text-[11px] text-ink-subtle flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-ink-subtle" />
                          {new Date(order.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>

                      {/* Mesa */}
                      <td className="py-4 px-4">
                        <span className="font-bold text-ink">
                          Mesa {order.tableNumber < 10 ? `0${order.tableNumber}` : order.tableNumber}
                        </span>
                      </td>

                      {/* Mesero */}
                      <td className="py-4 px-4 text-ink-muted font-medium">
                        {order.waiterName}
                      </td>

                      {/* Platos summary */}
                      <td className="py-4 px-4 max-w-xs">
                        <div className="font-semibold text-ink truncate">
                          {order.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
                        </div>
                        <div className="text-[11px] text-ink-subtle mt-0.5">
                          {order.items.reduce((s, i) => s + i.quantity, 0)} ítems en comanda
                        </div>
                      </td>

                      {/* Total */}
                      <td className="py-4 px-4">
                        <span className="font-bold text-primary text-sm tabular-nums">
                          ${order.total.toLocaleString('es-CO')}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        <StatusBadge status={order.status} size="sm" />
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 sm:px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setInspectedOrderId(order.id)}
                            className="p-2 rounded-xl bg-surface-soft hover:bg-surface-blush/50 text-secondary border border-line transition-colors cursor-pointer"
                            title="Ver detalle del ticket"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Action if ready */}
                          {isReady && canDeliver && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'Entregado')}
                              className="px-3.5 py-1.5 rounded-xl bg-success hover:bg-success-hover active:scale-95 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[36px]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Entregar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspected Order Modal */}
      {inspectedOrder && (
        <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface w-full max-w-lg rounded-3xl shadow-2xl border border-line overflow-hidden animate-in fade-in zoom-in-95">
            {/* Header */}
            <div className="mesalink-panel-gradient text-white p-5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-semibold tracking-tight">
                    Ticket #{inspectedOrder.id}
                  </span>
                  <span className="text-xs bg-primary text-white px-2.5 py-0.5 rounded-full font-bold">
                    Mesa {inspectedOrder.tableNumber}
                  </span>
                </div>
                <div className="text-xs text-surface-blush/90 mt-1">
                  Tomado por: {inspectedOrder.waiterName} • {new Date(inspectedOrder.createdAt).toLocaleString()}
                </div>
              </div>

              <button
                onClick={() => setInspectedOrderId(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg cursor-pointer"
                aria-label="Cerrar ticket"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 max-h-[60vh] overflow-y-auto space-y-4">
              <div className="flex items-center justify-between p-3 bg-surface-soft/60 border border-line rounded-2xl">
                <span className="text-xs font-bold text-ink-muted uppercase">Estado:</span>
                <StatusBadge status={inspectedOrder.status} size="md" />
              </div>

              {inspectedOrder.notes && (
                <div className="p-3 bg-accent-soft rounded-2xl border border-accent-border text-xs text-ink flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Observación: </span>
                    {inspectedOrder.notes}
                  </div>
                </div>
              )}

              {/* Items */}
              <div>
                <h4 className="text-xs font-bold text-ink-muted uppercase tracking-wider mb-2">
                  Platos del Ticket
                </h4>
                <div className="space-y-2">
                  {inspectedOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl bg-surface border border-line flex items-start justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-ink text-sm">
                          <span className="text-primary mr-1.5">{item.quantity}x</span>
                          {item.productName}
                        </div>
                        {item.notes && (
                          <div className="text-[11px] text-accent font-semibold mt-0.5 bg-accent-soft inline-block px-2 py-0.5 rounded-full border border-accent-border">
                            Nota: {item.notes}
                          </div>
                        )}
                        <div className="text-[11px] text-ink-subtle mt-1">
                          Precio histórico: ${item.unitPrice.toLocaleString('es-CO')}
                        </div>
                      </div>

                      <div className="font-bold text-primary text-sm tabular-nums">
                        ${item.subtotal.toLocaleString('es-CO')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total */}
              <div className="pt-3 border-t border-line flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">Total Consolidado:</span>
                <span className="text-2xl font-bold text-primary tabular-nums">
                  ${inspectedOrder.total.toLocaleString('es-CO')}
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-canvas border-t border-line flex items-center justify-end gap-2">
              <button
                onClick={() => setInspectedOrderId(null)}
                className="px-4 py-2 rounded-xl border border-line-strong text-ink text-xs font-semibold hover:bg-surface-soft cursor-pointer"
              >
                Cerrar
              </button>

              {inspectedOrder.status === 'Listo' && canDeliver && (
                <button
                  onClick={() => {
                    updateOrderStatus(inspectedOrder.id, 'Entregado');
                    setInspectedOrderId(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-success hover:bg-success-hover text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirmar Entrega
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
