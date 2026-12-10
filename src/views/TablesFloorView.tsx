import React, { useState, useRef, useMemo, useCallback } from 'react';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import { Table } from '../types/index.ts';
import { TableCard } from '../components/TableCard.tsx';
import { StatusBadge } from '../components/ui/StatusBadge.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { OptimizedImage } from '../components/ui/OptimizedImage.tsx';
import { ResponsiveSelect } from '../components/ui/ResponsiveSelect.tsx';
import { FoodPlateShowcase } from '../components/showcase/FoodPlateShowcase.tsx';
import { FoodDetailModal } from '../components/showcase/FoodDetailModal.tsx';
import { HeroCulinaryBackdrop } from '../components/ui/CulinaryDecor.tsx';
import { PLATES_CATALOG, PlateMeta } from '../data/platesCatalog.ts';
import {
  LayoutGrid,
  PlusCircle,
  X,
  Clock,
  CheckCircle2,
  UtensilsCrossed,
  Sparkles,
  ArrowDown,
  ShoppingBag,
  Plus,
  Minus,
  MousePointerClick,
} from 'lucide-react';

export const TablesFloorView: React.FC = () => {
  const {
    tables,
    orders,
    products,
    getTableStatus,
    updateOrderStatus,
    setActiveView,
    setSelectedTableForOrder,
    currentUser,
    draftCart,
    addToDraftCart,
    updateDraftQuantity,
  } = useRestaurant();

  const [statusFilter, setStatusFilter] = useState<'all' | 'Disponible' | 'Ocupada'>('all');
  const [areaFilter, setAreaFilter] = useState<string>('all');
  const [inspectedOrderId, setInspectedOrderId] = useState<number | null>(null);
  const [selectedPlateIdx, setSelectedPlateIdx] = useState<number>(0);
  const [is3DModalOpen, setIs3DModalOpen] = useState(false);

  const salonSectionRef = useRef<HTMLDivElement>(null);
  const plateProductsSectionRef = useRef<HTMLDivElement>(null);

  const inspectedOrder = useMemo(
    () => orders.find((o) => o.id === inspectedOrderId),
    [orders, inspectedOrderId]
  );

  const filteredTables = useMemo(
    () =>
      tables.filter((t) => {
        const status = getTableStatus(t.id);
        if (statusFilter !== 'all' && status !== statusFilter) return false;
        if (areaFilter !== 'all' && t.area !== areaFilter) return false;
        return true;
      }),
    [tables, getTableStatus, statusFilter, areaFilter]
  );

  const areas = useMemo(
    () => ['all', ...Array.from(new Set(tables.map((t) => t.area || 'Salón Principal')))],
    [tables]
  );

  const handleOpenOrder = useCallback(
    (table: Table) => {
      setSelectedTableForOrder(table);
      setActiveView('nuevo-pedido');
    },
    [setSelectedTableForOrder, setActiveView]
  );

  const handleViewOrder = useCallback((orderId: number) => {
    setInspectedOrderId(orderId);
  }, []);

  const handlePlate3DClick = useCallback((idx: number, _plate: PlateMeta) => {
    setSelectedPlateIdx(idx);
    setIs3DModalOpen(true);
  }, []);

  const occupiedCount = useMemo(
    () => tables.filter((t) => getTableStatus(t.id) === 'Ocupada').length,
    [tables, getTableStatus]
  );
  const availableCount = tables.length - occupiedCount;
  const readyOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'Listo').length,
    [orders]
  );
  const draftItemsCount = useMemo(
    () => draftCart.reduce((acc, item) => acc + item.quantity, 0),
    [draftCart]
  );

  const activePlate = PLATES_CATALOG[selectedPlateIdx] || PLATES_CATALOG[0];
  const activePlateProducts = useMemo(
    () => products.filter((p) => p.category === activePlate.category),
    [products, activePlate.category]
  );

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 space-y-16">
      {/* =====================================================================
          1. PORTADA EDITORIAL JETON CON 5 PLATOS DE COMIDA 3D GIRATORIOS
         ===================================================================== */}
      <section
        style={{
          boxShadow: 'var(--shadow-elevated)',
        }}
        className="mesalink-hero-gradient relative w-full min-h-[560px] sm:min-h-[620px] lg:min-h-[680px] rounded-[28px] sm:rounded-[32px] overflow-hidden flex flex-col justify-between gap-6 lg:gap-8 p-5 sm:p-8 lg:p-11 select-none border border-white/15"
      >
        {/* Fondo dinámico vectorial con trazos culinarios y de pedidos */}
        <HeroCulinaryBackdrop />

        {/* Top Row inside Hero: Clean Interactive Guide & Single Action Pill */}
        <div className="relative z-20 flex items-center justify-between gap-3 pt-0.5 sm:pt-1">
          <span className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-medium tracking-[0.02em]">
            <MousePointerClick className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Haz clic en cualquier plato para ver sus productos</span>
            <span className="sm:hidden">Platos de Autor · MesaLink</span>
          </span>

          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              onClick={() => setIs3DModalOpen(true)}
              className="px-3.5 py-1.5 sm:py-2 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/35 text-white text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{activePlate.shortName}</span>
            </button>
          </div>
        </div>

        {/* Desktop Food Showcase en flujo normal (sin solaparse con cabecera ni tarjeta inferior) */}
        <div className="hidden lg:flex relative z-20 my-auto py-2">
          <FoodPlateShowcase
            variant="hero"
            activeDishIndex={selectedPlateIdx}
            onDishChange={(idx) => setSelectedPlateIdx(idx)}
            onPlateClick={handlePlate3DClick}
          />
        </div>

        {/* Mobile / Tablet Carousel de Platos - Fila interactiva táctil situada arriba del titular para evitar solapamiento visual */}
        <div className="lg:hidden relative z-20 my-auto py-2 w-full">
          <div className="flex items-center justify-between text-white/85 text-[11px] mb-2 px-1">
            <span>Selecciona un plato de autor:</span>
            <span className="font-semibold text-white">{activePlate.shortName}</span>
          </div>
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-2 px-1 snap-x">
            {PLATES_CATALOG.map((plate, idx) => {
              const isActive = selectedPlateIdx === idx;
              return (
                <button
                  key={plate.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlateIdx(idx);
                    setIs3DModalOpen(true);
                  }}
                  className={`shrink-0 snap-center flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    isActive ? 'scale-105' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div
                    className={`relative rounded-full p-1 bg-white/20 backdrop-blur-md border border-white/40 ${
                      isActive ? 'ring-3 ring-surface-blush shadow-lg' : ''
                    }`}
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full p-1 bg-gradient-to-br from-surface via-canvas to-surface-soft shadow-inner flex items-center justify-center">
                      <div className="w-full h-full rounded-full overflow-hidden border border-line bg-ink/5">
                        <OptimizedImage
                          src={plate.image}
                          alt={plate.name}
                          width={80}
                          height={80}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
                      isActive
                        ? 'bg-surface text-secondary shadow-xs'
                        : 'bg-white/25 text-white'
                    }`}
                  >
                    {plate.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Middle Editorial Typography & Actions */}
        <div className="relative z-20 mt-2 lg:mt-0 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
          <div className="lg:col-span-7">
            <h1
              style={{ fontFamily: "'Nunito', 'Plus Jakarta Sans', sans-serif" }}
              className="font-extrabold text-white drop-shadow-[0_6px_28px_rgba(69,3,28,0.38)] text-4xl sm:text-5xl lg:text-[5.25rem] leading-[0.98] tracking-[-0.03em]"
            >
              Todo en uno
              <br />
              para tus pedidos
            </h1>
            <div className="mt-4 hidden lg:flex items-center gap-2">
              <span className="h-1.5 w-20 rounded-full bg-gradient-to-r from-surface-blush via-primary-vibrant to-transparent" />
              <span className="h-1.5 w-3 rounded-full bg-surface-blush/80" />
            </div>
            <p className="text-white/95 text-sm sm:text-base lg:text-lg font-normal leading-[1.35] max-w-sm mt-3 lg:hidden">
              Un solo sistema para tus pedidos, mesas y platos de autor.
            </p>

            {/* Botones de acción directos en mobile situados debajo del texto */}
            <div className="flex items-center gap-2.5 mt-4 lg:hidden">
              <button
                type="button"
                onClick={() => setIs3DModalOpen(true)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-surface text-secondary hover:bg-surface-soft text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
              >
                <UtensilsCrossed className="w-4 h-4 shrink-0" />
                <span className="truncate">Ver Productos</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const firstAvailable = tables.find((t) => getTableStatus(t.id) === 'Disponible');
                  if (firstAvailable) handleOpenOrder(firstAvailable);
                  else setActiveView('nuevo-pedido');
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-ink/50 hover:bg-ink/70 backdrop-blur-md border border-white/35 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">Tomar Pedido</span>
              </button>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-5 pointer-events-auto">
            <div className="ml-glass-panel rounded-2xl p-6 space-y-5">
              <p className="text-white text-lg font-medium leading-[1.35]">
                Un solo sistema para tus pedidos, mesas y platos de autor.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setIs3DModalOpen(true)}
                  className="px-5 py-3 rounded-xl bg-surface text-secondary hover:bg-surface-soft hover:-translate-y-0.5 text-xs font-bold flex items-center gap-2 transition-all shadow-[0_8px_22px_rgba(69,3,28,0.28)] cursor-pointer"
                >
                  <UtensilsCrossed className="w-4 h-4" />
                  <span>Ver Productos del Plato</span>
                </button>

                <button
                  onClick={() => {
                    const firstAvailable = tables.find((t) => getTableStatus(t.id) === 'Disponible');
                    if (firstAvailable) handleOpenOrder(firstAvailable);
                    else setActiveView('nuevo-pedido');
                  }}
                  className="px-5 py-3 rounded-xl bg-ink/60 hover:bg-ink/80 hover:-translate-y-0.5 backdrop-blur-md border border-white/35 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-surface-blush" />
                  <span>Tomar Pedido</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar inside Hero */}
        <div className="relative z-20 mt-4 lg:mt-8 pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <button
              onClick={() =>
                plateProductsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
              }
              className="px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 text-white text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
              <span>Explorar</span>
            </button>

            <button
              onClick={() => setIs3DModalOpen(true)}
              className="sm:hidden px-3.5 py-1.5 rounded-full bg-ink/55 hover:bg-ink/75 backdrop-blur-md border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Pedido ({draftItemsCount})</span>
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-full bg-ink/55 backdrop-blur-md text-white shadow-[0_8px_24px_rgba(69,3,28,0.35)] border border-white/20 max-w-full overflow-x-auto no-scrollbar">
            {PLATES_CATALOG.map((plate, idx) => (
              <button
                key={plate.id}
                onClick={() => {
                  setSelectedPlateIdx(idx);
                  setIs3DModalOpen(true);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  selectedPlateIdx === idx
                    ? 'bg-surface text-secondary'
                    : 'text-white/95 hover:bg-white/15'
                }`}
              >
                {plate.shortName}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIs3DModalOpen(true)}
            className="hidden sm:flex px-4 py-2 rounded-full bg-ink/55 hover:bg-ink/75 backdrop-blur-md border border-white/25 text-white text-xs font-semibold items-center gap-2 transition-all cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Pedido ({draftItemsCount})</span>
          </button>
        </div>
      </section>

      {/* =====================================================================
          2. PRODUCTOS DEL PLATO 3D SELECCIONADO
         ===================================================================== */}
      <section ref={plateProductsSectionRef} className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-line pb-6">
          <div>
            <span className="ml-eyebrow inline-block mb-2">
              Productos del Plato Seleccionado
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold text-ink tracking-tight leading-tight">
              {activePlate.name}
            </h2>
            <p className="text-sm text-ink-muted mt-2 max-w-2xl leading-relaxed">
              {activePlate.description}
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 max-w-full">
            {PLATES_CATALOG.map((plate, idx) => (
              <button
                key={plate.id}
                onClick={() => setSelectedPlateIdx(idx)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                  selectedPlateIdx === idx
                    ? 'bg-primary text-white border-transparent shadow-xs'
                    : 'bg-surface-soft/80 text-ink border-line hover:bg-surface-blush/50'
                }`}
              >
                {plate.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {activePlateProducts.map((product) => {
            const inCart = draftCart.find((i) => i.product.id === product.id);
            const qty = inCart ? inCart.quantity : 0;

            return (
              <div
                key={product.id}
                className={`ml-card p-6 flex flex-col justify-between ${
                  qty > 0
                    ? 'border-primary-vibrant ring-2 ring-primary-vibrant/20'
                    : 'border-line hover:border-secondary-border'
                }`}
              >
                <div>
                  <div className="relative h-48 rounded-xl overflow-hidden mb-5 bg-surface-soft">
                    <OptimizedImage
                      src={product.image}
                      alt={product.name}
                      width={600}
                      height={380}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold text-ink leading-snug">
                      {product.name}
                    </h3>
                    <span className="text-lg font-bold text-primary shrink-0 tabular-nums">
                      ${product.price.toLocaleString('es-CO')}
                    </span>
                  </div>

                  <p className="text-xs text-ink-muted mt-2 leading-relaxed">
                    {product.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-line flex items-center justify-between">
                  <button
                    onClick={() => setIs3DModalOpen(true)}
                    className="text-xs font-semibold text-accent hover:text-accent-hover hover:underline transition-colors cursor-pointer"
                  >
                    Ver detalle
                  </button>

                  {qty === 0 ? (
                    <button
                      onClick={() => addToDraftCart(product, 1)}
                      className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Incluir en pedido</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 bg-surface-soft border border-secondary-border rounded-xl px-2 py-1">
                      <button
                        onClick={() => updateDraftQuantity(product.id, -1)}
                        className="w-7 h-7 rounded-lg bg-surface text-secondary flex items-center justify-center hover:bg-secondary hover:text-white transition-colors cursor-pointer"
                        aria-label="Restar 1"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[20px] text-center text-xs font-bold text-ink tabular-nums">
                        {qty}
                      </span>
                      <button
                        onClick={() => updateDraftQuantity(product.id, 1)}
                        className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center hover:bg-primary-hover transition-colors cursor-pointer"
                        aria-label="Sumar 1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          3. PLANO DEL SALÓN & GESTIÓN DE MESAS
         ===================================================================== */}
      <section ref={salonSectionRef} className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <div>
            <span className="ml-eyebrow inline-block mb-2">
              Operación en Tiempo Real
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold text-ink tracking-tight leading-tight">
              Salón & Mesas
            </h2>
          </div>

          {(currentUser?.role === 'mesero' || currentUser?.role === 'administrador') && (
            <button
              onClick={() => {
                const firstAvailable = tables.find((t) => getTableStatus(t.id) === 'Disponible');
                if (firstAvailable) handleOpenOrder(firstAvailable);
                else setActiveView('nuevo-pedido');
              }}
              className="py-2.5 px-5 rounded-xl text-white bg-primary hover:bg-primary-hover active:bg-primary-active font-semibold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nuevo Pedido {draftItemsCount > 0 ? `(${draftItemsCount})` : ''}</span>
            </button>
          )}
        </div>

        {/* Dimensional Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="ml-card ml-card-interactive p-5 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-success" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink-subtle">Mesas Libres</span>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="text-3xl sm:text-4xl font-extrabold text-ink tabular-nums">
                {availableCount}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-success-soft text-success">
                Listas
              </span>
            </div>
          </div>

          <div className="ml-card ml-card-interactive p-5 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-primary-vibrant" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink-subtle">Mesas Ocupadas</span>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="text-3xl sm:text-4xl font-extrabold text-primary tabular-nums">
                {occupiedCount}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary-soft text-primary">
                En servicio
              </span>
            </div>
          </div>

          <div className="ml-card ml-card-interactive p-5 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-secondary" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink-subtle">Pedidos Listos</span>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="text-3xl sm:text-4xl font-extrabold text-secondary tabular-nums">
                {readyOrdersCount}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-secondary-soft text-secondary">
                Al pase
              </span>
            </div>
          </div>

          <div className="ml-card ml-card-interactive p-5 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-accent" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink-subtle">Ocupación</span>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="text-3xl sm:text-4xl font-extrabold text-accent tabular-nums">
                {tables.length > 0 ? Math.round((occupiedCount / tables.length) * 100) : 0}%
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent">
                Salón
              </span>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                statusFilter === 'all'
                  ? 'bg-primary text-white border-transparent shadow-xs'
                  : 'bg-surface-soft/80 text-ink border-line hover:bg-surface-blush/50'
              }`}
            >
              Todas ({tables.length})
            </button>
            <button
              onClick={() => setStatusFilter('Disponible')}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                statusFilter === 'Disponible'
                  ? 'bg-primary text-white border-transparent shadow-xs'
                  : 'bg-surface-soft/80 text-ink border-line hover:bg-surface-blush/50'
              }`}
            >
              Libres ({availableCount})
            </button>
            <button
              onClick={() => setStatusFilter('Ocupada')}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                statusFilter === 'Ocupada'
                  ? 'bg-primary text-white border-transparent shadow-xs'
                  : 'bg-surface-soft/80 text-ink border-line hover:bg-surface-blush/50'
              }`}
            >
              Ocupadas ({occupiedCount})
            </button>
          </div>

          {areas.length > 2 && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold text-ink-muted shrink-0">Área:</span>
              <div className="flex-1 sm:w-48">
                <ResponsiveSelect
                  ariaLabel="Filtrar mesas por área"
                  value={areaFilter}
                  onChange={setAreaFilter}
                  triggerClassName="text-xs py-2 min-h-[40px]"
                  options={areas.map((a) => ({
                    value: a,
                    label: a === 'all' ? 'Todas las áreas' : a,
                  }))}
                />
              </div>
            </div>
          )}
        </div>

        {/* Tables Grid */}
        {filteredTables.length === 0 ? (
          <EmptyState
            icon={<LayoutGrid className="w-7 h-7" />}
            title="No hay mesas con el filtro seleccionado"
            description="Ajuste los filtros de estado o área para visualizar las mesas del salón."
            action={
              <button
                onClick={() => {
                  setStatusFilter('all');
                  setAreaFilter('all');
                }}
                className="text-xs font-semibold text-accent hover:underline cursor-pointer"
              >
                Restablecer filtros
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTables.map((table) => (
              <TableCard
                key={table.id}
                table={table}
                onOpenOrder={handleOpenOrder}
                onViewOrder={handleViewOrder}
              />
            ))}
          </div>
        )}
      </section>

      {/* Modal de Inspección de Pedido Activo en Mesa */}
      {inspectedOrder && (
        <div className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl max-w-lg w-full p-6 border border-line shadow-2xl">
            <div className="flex items-start justify-between pb-4 border-b border-line">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-xl font-semibold text-ink">
                    Comanda #{inspectedOrder.id} · Mesa {inspectedOrder.tableNumber}
                  </h3>
                  <StatusBadge status={inspectedOrder.status} size="sm" />
                </div>
                <div className="text-xs text-ink-muted mt-1 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-secondary" />
                  <span>{new Date(inspectedOrder.createdAt).toLocaleTimeString()}</span>
                  <span>·</span>
                  <span>{inspectedOrder.waiterName}</span>
                </div>
              </div>
              <button
                onClick={() => setInspectedOrderId(null)}
                className="p-1.5 rounded-full text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors cursor-pointer"
                aria-label="Cerrar comanda"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-line max-h-60 overflow-y-auto pr-1">
              {inspectedOrder.items.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-primary mr-2">{item.quantity}x</span>
                    <span className="text-ink font-medium">{item.productName}</span>
                  </div>
                  <span className="text-ink font-semibold tabular-nums">
                    ${item.subtotal.toLocaleString('es-CO')}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-line flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted uppercase tracking-[0.04em]">
                Total Comanda
              </span>
              <span className="text-xl font-bold text-primary tabular-nums">
                ${inspectedOrder.total.toLocaleString('es-CO')}
              </span>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              {inspectedOrder.status === 'Listo' &&
                (currentUser?.role === 'mesero' || currentUser?.role === 'administrador') && (
                  <button
                    onClick={() => {
                      updateOrderStatus(inspectedOrder.id, 'Entregado');
                      setInspectedOrderId(null);
                    }}
                    className="py-2.5 px-4 rounded-xl bg-success hover:bg-success-hover text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Marcar Entregado (Liberar Mesa)
                  </button>
                )}
              <button
                onClick={() => setInspectedOrderId(null)}
                className="py-2.5 px-4 rounded-xl border border-line-strong bg-surface text-ink hover:bg-surface-soft font-semibold text-xs cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Detalle de Productos y Comanda */}
      <FoodDetailModal
        isOpen={is3DModalOpen}
        onClose={() => setIs3DModalOpen(false)}
        initialDishIndex={selectedPlateIdx}
        onSelectDishCategory={() => {
          setIs3DModalOpen(false);
          setActiveView('nuevo-pedido');
        }}
      />
    </div>
  );
};
