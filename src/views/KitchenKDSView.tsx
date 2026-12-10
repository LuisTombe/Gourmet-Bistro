import React, { useState } from 'react';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import { Order } from '../types/index.ts';
import {
  ChefHat,
  Clock,
  Flame,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Check,
  RotateCw,
  Bell,
  Utensils,
} from 'lucide-react';

export const KitchenKDSView: React.FC = () => {
  const { orders, updateOrderStatus, currentUser } = useRestaurant();
  const [now, setNow] = useState(Date.now());
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [mobileLane, setMobileLane] = useState<'all' | 'pendientes' | 'preparacion' | 'listos'>('all');
  const canPrepare = currentUser?.role === 'cocinero' || currentUser?.role === 'administrador';
  const canDeliver = currentUser?.role === 'mesero' || currentUser?.role === 'administrador';

  const handleAdvanceStatus = async (orderId: number, nextStatus: 'En preparación' | 'Listo' | 'Entregado') => {
    if (updatingOrderId === orderId) return;
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  React.useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(interval);
  }, []);

  const getElapsed = (dateStr: string) => {
    const diff = Math.floor((now - new Date(dateStr).getTime()) / (1000 * 60));
    return Math.max(1, diff);
  };

  const activeOrders = orders.filter(
    (o) => o.status === 'Pendiente' || o.status === 'En preparación' || o.status === 'Listo'
  );

  const pendientes = activeOrders.filter((o) => o.status === 'Pendiente');
  const enPreparacion = activeOrders.filter((o) => o.status === 'En preparación');
  const listos = activeOrders.filter((o) => o.status === 'Listo');

  const renderTicketCard = (order: Order) => {
    const elapsed = getElapsed(order.createdAt);
    const isOverdue = elapsed >= 20;

    return (
      <div
        key={order.id}
        className={`ml-card ml-card-interactive relative overflow-hidden flex flex-col justify-between ${
          isOverdue
            ? 'border-secondary ring-2 ring-secondary/25'
            : order.status === 'Listo'
            ? 'border-success'
            : order.status === 'En preparación'
            ? 'border-accent'
            : 'border-primary-border'
        }`}
      >
        {/* Franja superior de prioridad/estado KDS */}
        <div
          aria-hidden="true"
          className={`h-1.5 w-full ${
            isOverdue
              ? 'bg-gradient-to-r from-ink via-secondary to-primary-vibrant animate-pulse'
              : order.status === 'Listo'
              ? 'bg-gradient-to-r from-success to-emerald-400'
              : order.status === 'En preparación'
              ? 'bg-gradient-to-r from-accent to-indigo-400'
              : 'bg-gradient-to-r from-secondary to-primary-vibrant'
          }`}
        />
        {/* Ticket Header */}
        <div
          className={`p-4 border-b border-line flex items-center justify-between ${
            isOverdue
              ? 'bg-secondary-soft'
              : order.status === 'Listo'
              ? 'bg-success-soft/75'
              : order.status === 'En preparación'
              ? 'bg-accent-soft/80'
              : 'bg-primary-soft/65'
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-semibold text-ink tracking-tight">
                Mesa {order.tableNumber < 10 ? `0${order.tableNumber}` : order.tableNumber}
              </span>
              <span className="text-xs font-semibold text-ink-muted">
                #{order.id}
              </span>
            </div>
            <div className="text-[11px] text-ink-muted mt-0.5">
              Atiende: <span className="font-semibold text-ink">{order.waiterName}</span>
            </div>
          </div>

          <div className="flex flex-col items-end">
            <div
              className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold tabular-nums ${
                isOverdue
                  ? 'bg-secondary text-white'
                  : 'bg-surface text-ink border border-line'
              }`}
            >
              <Clock className={`w-3 h-3 ${isOverdue ? 'text-surface-blush' : 'text-primary'}`} />
              {elapsed} min
            </div>
            <span className="text-[10px] text-ink-subtle mt-1">
              {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>

        {/* Ticket Items Body */}
        <div className="p-4 space-y-2.5 flex-1">
          {order.notes && (
            <div className="p-2.5 rounded-xl bg-accent-soft border border-accent-border text-xs text-ink flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
              <span className="font-semibold">{order.notes}</span>
            </div>
          )}

          <div className="space-y-2">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-canvas border border-line flex flex-col gap-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-ink flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {item.quantity}
                    </span>
                    <span className="leading-snug">{item.productName}</span>
                  </div>
                </div>

                {item.notes && (
                  <div className="text-[11px] font-semibold text-accent bg-accent-soft border border-accent-border/70 px-2.5 py-0.5 rounded-lg flex items-center gap-1 mt-1">
                    <FileText className="w-3 h-3 text-accent" />
                    <span>{item.notes}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Action Button Footer */}
        <div className="p-4 bg-surface border-t-2 border-dashed border-line">
          {order.status === 'Pendiente' && (
            canPrepare ? (
              <button
                onClick={() => handleAdvanceStatus(order.id, 'En preparación')}
                disabled={updatingOrderId === order.id}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-50 text-white font-semibold text-xs tracking-[0.02em] flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                {updatingOrderId === order.id ? 'Actualizando...' : 'Iniciar Preparación'}
              </button>
            ) : (
              <div className="text-center py-1.5 px-3 rounded-xl bg-surface-soft text-[11px] font-semibold text-ink-muted">
                En espera de inicio por Cocina (RN-06)
              </div>
            )
          )}

          {order.status === 'En preparación' && (
            canPrepare ? (
              <button
                onClick={() => handleAdvanceStatus(order.id, 'Listo')}
                disabled={updatingOrderId === order.id}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-accent hover:bg-accent-hover active:bg-accent-active disabled:opacity-50 text-white font-semibold text-xs tracking-[0.02em] flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {updatingOrderId === order.id ? 'Actualizando...' : 'Marcar como Listo al Pase'}
              </button>
            ) : (
              <div className="text-center py-1.5 px-3 rounded-xl bg-accent-soft text-[11px] font-semibold text-accent">
                En preparación por Cocina (RN-06)
              </div>
            )
          )}

          {order.status === 'Listo' && (
            canDeliver ? (
              <button
                onClick={() => handleAdvanceStatus(order.id, 'Entregado')}
                disabled={updatingOrderId === order.id}
                className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-success hover:bg-success-hover active:scale-[0.99] disabled:opacity-50 text-white font-semibold text-sm tracking-[0.02em] flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" />
                {updatingOrderId === order.id ? 'Entregando...' : 'Confirmar Entrega en Mesa'}
              </button>
            ) : (
              <div className="text-center py-1 space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success bg-success-soft border border-success-border px-4 py-1.5 rounded-full">
                  <Check className="w-3.5 h-3.5 text-success" />
                  Listo en el pase · Esperando entrega
                </span>
                <p className="text-[10px] text-ink-subtle">
                  Entrega confirmada por Mesero o Administrador (RN-06)
                </p>
              </div>
            )
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Editorial KDS Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-line">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center text-white shadow-xs">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <span className="ml-eyebrow inline-block mb-1">
              Línea de Fuego en Vivo
            </span>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-ink leading-[1.02]">
              Cocina KDS
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-surface-soft px-4 py-2 rounded-full border border-secondary-border text-xs text-ink font-semibold">
            <span className="w-2 h-2 rounded-full bg-primary-vibrant" />
            <span>{activeOrders.length} comandas activas</span>
          </div>

          <button
            onClick={() => setNow(Date.now())}
            className="p-2.5 bg-surface hover:bg-surface-soft text-ink rounded-full border border-line-strong transition-colors cursor-pointer"
            title="Refrescar tiempos"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Selector de carril en dispositivos móviles */}
      <div className="md:hidden mt-6 flex items-center gap-1.5 p-1 rounded-full bg-surface-soft border border-line overflow-x-auto no-scrollbar">
        <button
          onClick={() => setMobileLane('all')}
          className={`flex-1 min-w-[70px] py-1.5 px-3 rounded-full text-xs font-semibold text-center transition-all ${
            mobileLane === 'all'
              ? 'bg-primary text-white shadow-xs'
              : 'text-ink hover:bg-surface'
          }`}
        >
          Todos ({activeOrders.length})
        </button>
        <button
          onClick={() => setMobileLane('pendientes')}
          className={`flex-1 min-w-[85px] py-1.5 px-3 rounded-full text-xs font-semibold text-center transition-all ${
            mobileLane === 'pendientes'
              ? 'bg-primary text-white shadow-xs'
              : 'text-ink hover:bg-surface'
          }`}
        >
          Pendientes ({pendientes.length})
        </button>
        <button
          onClick={() => setMobileLane('preparacion')}
          className={`flex-1 min-w-[95px] py-1.5 px-3 rounded-full text-xs font-semibold text-center transition-all ${
            mobileLane === 'preparacion'
              ? 'bg-accent text-white shadow-xs'
              : 'text-ink hover:bg-surface'
          }`}
        >
          En Fuego ({enPreparacion.length})
        </button>
        <button
          onClick={() => setMobileLane('listos')}
          className={`flex-1 min-w-[75px] py-1.5 px-3 rounded-full text-xs font-semibold text-center transition-all ${
            mobileLane === 'listos'
              ? 'bg-success text-white shadow-xs'
              : 'text-ink hover:bg-surface'
          }`}
        >
          Listos ({listos.length})
        </button>
      </div>

      {/* 3 Lane Editorial Kanban Flow */}
      <div className="mt-6 md:mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Lane 1: PENDIENTES */}
        <div className={`space-y-4 ${mobileLane !== 'all' && mobileLane !== 'pendientes' ? 'hidden md:block' : 'block'}`}>
          <div className="bg-primary-soft p-4 rounded-2xl border border-primary-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-primary-vibrant" />
              <h2 className="font-bold text-sm text-ink tracking-[0.03em] uppercase">
                1. Pendientes
              </h2>
            </div>
            <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-surface text-primary border border-primary-border">
              {pendientes.length}
            </span>
          </div>

          <div className="space-y-4">
            {pendientes.length === 0 ? (
              <div className="text-center py-12 bg-surface rounded-2xl border border-dashed border-line-strong text-ink-muted text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-line-strong" />
                <p className="font-semibold text-ink">Sin comandas pendientes</p>
                <p className="text-[11px] mt-0.5">Los nuevos pedidos aparecerán aquí.</p>
              </div>
            ) : (
              pendientes.map(renderTicketCard)
            )}
          </div>
        </div>

        {/* Lane 2: EN PREPARACIÓN */}
        <div className={`space-y-4 ${mobileLane !== 'all' && mobileLane !== 'preparacion' ? 'hidden md:block' : 'block'}`}>
          <div className="bg-accent-soft p-4 rounded-2xl border border-accent-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-accent" />
              <h2 className="font-bold text-sm text-ink tracking-[0.03em] uppercase">
                2. En Preparación
              </h2>
            </div>
            <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-surface text-accent border border-accent-border">
              {enPreparacion.length}
            </span>
          </div>

          <div className="space-y-4">
            {enPreparacion.length === 0 ? (
              <div className="text-center py-12 bg-surface rounded-2xl border border-dashed border-line-strong text-ink-muted text-xs">
                <Utensils className="w-8 h-8 mx-auto mb-2 text-line-strong" />
                <p className="font-semibold text-ink">Sin platos en fuego</p>
                <p className="text-[11px] mt-0.5">Avance un pedido pendiente al iniciar cocción.</p>
              </div>
            ) : (
              enPreparacion.map(renderTicketCard)
            )}
          </div>
        </div>

        {/* Lane 3: LISTOS AL PASE */}
        <div className={`space-y-4 ${mobileLane !== 'all' && mobileLane !== 'listos' ? 'hidden md:block' : 'block'}`}>
          <div className="bg-success-soft p-4 rounded-2xl border border-success-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-success" />
              <h2 className="font-bold text-sm text-ink tracking-[0.03em] uppercase">
                3. Listos al Pase
              </h2>
            </div>
            <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-surface text-success border border-success-border">
              {listos.length}
            </span>
          </div>

          <div className="space-y-4">
            {listos.length === 0 ? (
              <div className="text-center py-12 bg-surface rounded-2xl border border-dashed border-line-strong text-ink-muted text-xs">
                <Bell className="w-8 h-8 mx-auto mb-2 text-line-strong" />
                <p className="font-semibold text-ink">Pase despejado</p>
                <p className="text-[11px] mt-0.5">Los platos listos para servir se mostrarán aquí.</p>
              </div>
            ) : (
              listos.map(renderTicketCard)
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
