import React, { useState, useEffect, useMemo } from 'react';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import { ProductCategory } from '../types/index.ts';
import { calculateOrderTotal } from '../domain/rules.ts';
import { FoodDetailModal } from '../components/showcase/FoodDetailModal.tsx';
import { PLATES_CATALOG } from '../data/platesCatalog.ts';
import { useDebounce } from '../hooks/useDebounce.ts';
import { OptimizedImage } from '../components/ui/OptimizedImage.tsx';
import { ResponsiveSelect } from '../components/ui/ResponsiveSelect.tsx';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  UtensilsCrossed,
  Send,
  AlertCircle,
  FileText,
  ArrowLeft,
  Flame,
  Sparkles,
} from 'lucide-react';

export const NewOrderView: React.FC = () => {
  const {
    products,
    tables,
    getTableStatus,
    selectedTableForOrder,
    setSelectedTableForOrder,
    draftCart,
    addToDraftCart,
    updateDraftQuantity,
    removeFromDraftCart,
    updateDraftItemNote,
    clearDraftCart,
    createOrder,
    setActiveView,
    currentUser,
  } = useRestaurant();

  const [selectedTableId, setSelectedTableId] = useState<number | null>(() => {
    if (selectedTableForOrder && getTableStatus(selectedTableForOrder.id) === 'Disponible') {
      return selectedTableForOrder.id;
    }
    const firstAvailable = tables.find((t) => getTableStatus(t.id) === 'Disponible');
    return firstAvailable ? firstAvailable.id : null;
  });

  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'Todos'>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [generalNotes, setGeneralNotes] = useState('');
  const [activeItemNoteModal, setActiveItemNoteModal] = useState<number | null>(null);
  const [tempItemNote, setTempItemNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [is3DModalOpen, setIs3DModalOpen] = useState(false);
  const [active3DDishIdx, setActive3DDishIdx] = useState(0);

  useEffect(() => {
    if (selectedTableForOrder) {
      setSelectedTableId(selectedTableForOrder.id);
    }
  }, [selectedTableForOrder]);

  const categories: (ProductCategory | 'Todos')[] = [
    'Todos',
    'Entradas',
    'Carnes & Grill',
    'Pastas & Risottos',
    'Postres',
    'Bebidas & Bar',
  ];

  const debouncedSearch = useDebounce(searchQuery, 250);

  const filteredProducts = useMemo(
    () =>
      products.filter((prod) => {
        if (selectedCategory !== 'Todos' && prod.category !== selectedCategory) return false;
        if (debouncedSearch.trim()) {
          const q = debouncedSearch.toLowerCase();
          return (
            prod.name.toLowerCase().includes(q) ||
            prod.description.toLowerCase().includes(q) ||
            prod.category.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [products, selectedCategory, debouncedSearch]
  );

  const availableTables = tables.filter((t) => getTableStatus(t.id) === 'Disponible');
  const currentTable = tables.find((t) => t.id === selectedTableId);
  const isSelectedTableOccupied = selectedTableId ? getTableStatus(selectedTableId) === 'Ocupada' : false;

  const openNoteModal = (productId: number) => {
    const item = draftCart.find((i) => i.product.id === productId);
    if (item) {
      setTempItemNote(item.notes || '');
      setActiveItemNoteModal(productId);
    }
  };

  const saveItemNote = () => {
    if (activeItemNoteModal !== null) {
      updateDraftItemNote(activeItemNoteModal, tempItemNote);
      setActiveItemNoteModal(null);
    }
  };

  const cartCalculationItems = draftCart.map((item) => ({
    quantity: item.quantity,
    unitPrice: item.product.price,
  }));
  const total = calculateOrderTotal(cartCalculationItems);

  const handleSendToKitchen = async () => {
    setErrorMsg(null);
    if (!selectedTableId) {
      setErrorMsg('Debe seleccionar una mesa válida para el pedido.');
      return;
    }
    if (isSelectedTableOccupied) {
      setErrorMsg(`La Mesa ${currentTable?.tableNumber} ya tiene un pedido activo.`);
      return;
    }
    if (draftCart.length === 0) {
      setErrorMsg('Debe agregar al menos un plato o bebida al pedido.');
      return;
    }

    setIsSubmitting(true);
    const orderItemsPayload = draftCart.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
      notes: item.notes,
    }));

    const result = await createOrder(selectedTableId, orderItemsPayload, generalNotes.trim() || undefined);
    setIsSubmitting(false);

    if (result.success) {
      clearDraftCart();
      setGeneralNotes('');
      setSelectedTableForOrder(null);
      setActiveView('mesas');
    } else {
      setErrorMsg(result.error || 'No se pudo registrar el pedido.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-line">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setActiveView('mesas')}
            className="w-11 h-11 rounded-full bg-surface-soft text-secondary hover:bg-secondary hover:text-white border border-secondary-border flex items-center justify-center transition-colors cursor-pointer"
            title="Volver a la portada y salón"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <span className="ml-eyebrow inline-block mb-1">
              Comanda Interactiva · Sincronizada con Menú de Autor
            </span>
            <h1 className="text-3xl sm:text-5xl font-semibold text-ink tracking-tight leading-[1.02]">
              Nuevo Pedido
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold px-4 py-2 rounded-full bg-success-soft text-success border border-success-border tracking-[0.02em]">
            {availableTables.length} mesas disponibles
          </span>
          <button
            onClick={() => {
              setActive3DDishIdx(0);
              setIs3DModalOpen(true);
            }}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-secondary text-white hover:bg-secondary-hover transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Explorar Platos del Menú</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-5 p-4 rounded-2xl bg-danger-soft border border-danger-border text-danger text-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-danger shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-danger hover:text-ink font-bold cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Main Editorial Grid: 8 cols Catalog, 4 cols Live Ticket */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Catalog */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* Search Bar & Category Pills */}
          <div className="ml-card p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-ink-subtle absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar plato, corte o bebida (ej. Ojo de Bife, Risotto, Burrata, Old Fashioned)..."
                className="ml-input w-full pl-11 pr-4 py-3 rounded-2xl text-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-accent hover:underline cursor-pointer"
                >
                  Limpiar
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold tracking-[0.02em] transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                    selectedCategory === cat
                      ? 'bg-primary text-white border-transparent shadow-xs'
                      : 'bg-surface border-line text-ink-muted hover:bg-surface-soft hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredProducts.map((prod) => {
              const inCart = draftCart.find((i) => i.product.id === prod.id);
              const matchingPlateIdx = PLATES_CATALOG.findIndex((pl) => pl.category === prod.category);

              return (
                <div
                  key={prod.id}
                  className={`ml-card ml-card-interactive overflow-hidden flex flex-col justify-between ${
                    !prod.available
                      ? 'opacity-55 border-line'
                      : inCart
                      ? 'border-primary-vibrant ring-2 ring-primary-vibrant/25'
                      : 'border-line hover:border-secondary-border'
                  }`}
                >
                  {/* Image & Station / 3D Badges */}
                  <div className="relative h-40 w-full bg-surface-soft overflow-hidden">
                    <OptimizedImage
                      src={prod.image}
                      alt={prod.name}
                      width={480}
                      height={160}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.04em] bg-surface/95 text-ink backdrop-blur-md border border-line/70">
                        {prod.station}
                      </span>
                    </div>

                    {matchingPlateIdx >= 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setActive3DDishIdx(matchingPlateIdx);
                          setIs3DModalOpen(true);
                        }}
                        className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-secondary text-white flex items-center gap-1 hover:bg-secondary-hover transition-colors cursor-pointer"
                        title="Ver este producto en su categoría de autor"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Ver Plato</span>
                      </button>
                    )}

                    {!prod.available && (
                      <div className="absolute inset-0 bg-ink/65 backdrop-blur-[1px] flex items-center justify-center">
                        <span className="bg-secondary text-white text-xs font-semibold px-3.5 py-1 rounded-full">
                          No Disponible
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] text-secondary font-semibold">{prod.category}</span>
                      <h3 className="font-semibold text-base text-ink leading-snug mt-0.5">
                        {prod.name}
                      </h3>
                      <p className="text-xs text-ink-muted line-clamp-2 mt-1 leading-relaxed">
                        {prod.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-line flex items-center justify-between">
                      <span className="text-lg font-bold text-primary tabular-nums">
                        ${prod.price.toLocaleString('es-CO')}
                      </span>

                      {prod.available && (
                        <div>
                          {inCart ? (
                            <div className="flex items-center gap-1.5 bg-surface-soft border border-secondary-border rounded-xl p-1">
                              <button
                                onClick={() => updateDraftQuantity(prod.id, -1)}
                                className="w-7 h-7 rounded-lg bg-surface text-secondary flex items-center justify-center hover:bg-secondary hover:text-white transition-all cursor-pointer"
                                aria-label="Restar 1"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center font-bold text-xs text-ink tabular-nums">
                                {inCart.quantity}
                              </span>
                              <button
                                onClick={() => updateDraftQuantity(prod.id, 1)}
                                className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center hover:bg-primary-hover transition-all cursor-pointer"
                                aria-label="Sumar 1"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setErrorMsg(null);
                                addToDraftCart(prod, 1);
                              }}
                              className="px-4 py-2 bg-primary hover:bg-primary-hover active:bg-primary-active text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Agregar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-14 bg-surface rounded-2xl border border-line">
              <UtensilsCrossed className="w-8 h-8 text-secondary mx-auto mb-2" />
              <p className="text-base font-semibold text-ink">No se encontraron productos</p>
              <p className="text-xs text-ink-muted mt-1">Intente con otro término o categoría.</p>
            </div>
          )}
        </div>

        {/* Right: Pinned Live Ticket (Estética de comanda profesional con cabecera en degradado) */}
        <div
          id="order-cart-panel"
          style={{
            boxShadow: 'var(--shadow-elevated)',
          }}
          className="lg:col-span-5 xl:col-span-4 bg-surface rounded-2xl border border-line overflow-visible lg:sticky lg:top-24"
        >
          {/* Editorial Ticket Header */}
          <div className="mesalink-panel-gradient text-white p-5 border-b border-white/15 rounded-t-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 text-surface-blush flex items-center justify-center">
                  <Flame className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h2 className="font-bold text-lg text-white leading-tight">
                    Comanda de Mesa
                  </h2>
                  <p className="text-[11px] text-surface-blush/90">
                    Atiende: {currentUser?.name || 'Mesero'}
                  </p>
                </div>
              </div>
              <span className="text-xs bg-surface text-secondary px-3 py-1 rounded-full font-bold shadow-xs">
                {draftCart.reduce((acc, i) => acc + i.quantity, 0)} ítems
              </span>
            </div>

            {/* Table Selection Dropdown */}
            <div>
              <label
                htmlFor="order-table-select"
                className="block text-[11px] font-bold text-surface-blush uppercase tracking-[0.04em] mb-1.5"
              >
                Asignar a Mesa
              </label>
              <ResponsiveSelect
                id="order-table-select"
                ariaLabel="Asignar a Mesa"
                placeholder="-- Seleccione una mesa --"
                value={selectedTableId ? String(selectedTableId) : ''}
                hasError={isSelectedTableOccupied}
                onChange={(rawVal) => {
                  const val = Number(rawVal);
                  setSelectedTableId(val || null);
                  const found = tables.find((t) => t.id === val) || null;
                  setSelectedTableForOrder(found);
                  setErrorMsg(null);
                }}
                options={[
                  { value: '', label: '-- Seleccione una mesa --' },
                  ...tables.map((t) => {
                    const status = getTableStatus(t.id);
                    return {
                      value: String(t.id),
                      label: `Mesa ${t.tableNumber < 10 ? `0${t.tableNumber}` : t.tableNumber}`,
                      sublabel: `${t.area} · ${t.capacity} comensales`,
                      badge: status,
                      badgeVariant: (status === 'Disponible' ? 'success' : 'danger') as
                        | 'success'
                        | 'danger',
                    };
                  }),
                ]}
              />

              {isSelectedTableOccupied && (
                <p className="text-[11px] text-danger font-semibold mt-1.5">
                  Esta mesa ya tiene un pedido activo en curso. Seleccione una mesa disponible.
                </p>
              )}
            </div>
          </div>

          {/* Ticket Line Items */}
          <div className="p-5 max-h-[40vh] overflow-y-auto divide-y divide-line">
            {draftCart.length === 0 ? (
              <div className="text-center py-10">
                <div className="w-11 h-11 rounded-full bg-surface-soft text-secondary flex items-center justify-center mx-auto mb-2.5">
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-ink">Comanda vacía</p>
                <p className="text-xs text-ink-muted mt-1">
                  Selecciona productos del listado o pulsa un plato para agregarlos.
                </p>
              </div>
            ) : (
              draftCart.map((item) => (
                <div key={item.product.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-ink flex items-center gap-1.5">
                        <span className="text-primary">{item.quantity}x</span>
                        <span className="truncate">{item.product.name}</span>
                      </div>
                      <div className="text-[11px] text-ink-subtle tabular-nums">
                        ${item.product.price.toLocaleString('es-CO')} c/u
                      </div>

                      {item.notes ? (
                        <button
                          onClick={() => openNoteModal(item.product.id)}
                          className="mt-1.5 text-[11px] font-semibold text-accent bg-accent-soft border border-accent-border px-2.5 py-0.5 rounded-full flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3 h-3 text-accent" />
                          <span>{item.notes}</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => openNoteModal(item.product.id)}
                          className="mt-1 text-[11px] text-accent hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                        >
                          + Nota de cocina
                        </button>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-ink tabular-nums">
                        ${(item.quantity * item.product.price).toLocaleString('es-CO')}
                      </div>

                      <div className="flex items-center gap-1 mt-1.5 justify-end">
                        <button
                          onClick={() => updateDraftQuantity(item.product.id, -1)}
                          className="w-6 h-6 rounded-lg bg-surface-soft hover:bg-secondary hover:text-white text-ink flex items-center justify-center text-xs transition-colors cursor-pointer"
                          aria-label="Disminuir"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold px-1 text-ink tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateDraftQuantity(item.product.id, 1)}
                          className="w-6 h-6 rounded-lg bg-surface-soft hover:bg-primary hover:text-white text-ink flex items-center justify-center text-xs transition-colors cursor-pointer"
                          aria-label="Aumentar"
                        >
                          +
                        </button>
                        <button
                          onClick={() => removeFromDraftCart(item.product.id)}
                          className="w-6 h-6 rounded-lg text-danger hover:bg-danger-soft flex items-center justify-center ml-1 cursor-pointer"
                          aria-label="Eliminar item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* General Notes for Kitchen */}
          <div className="p-4 bg-canvas border-t border-line">
            <label className="block text-[11px] font-bold text-ink-muted uppercase tracking-[0.04em] mb-1.5">
              Observaciones para cocina
            </label>
            <input
              type="text"
              value={generalNotes}
              onChange={(e) => setGeneralNotes(e.target.value)}
              placeholder="Ej. Término medio, servir entradas juntas..."
              className="ml-input w-full px-3.5 py-2.5 text-xs rounded-2xl"
            />
          </div>

          {/* Totals & Submit Footer */}
          <div className="p-5 bg-surface border-t-2 border-dashed border-line-strong space-y-3.5 rounded-b-2xl">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Subtotal ({draftCart.reduce((s, i) => s + i.quantity, 0)} productos):</span>
              <span className="font-semibold text-ink tabular-nums">
                ${total.toLocaleString('es-CO')}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-line">
              <span className="text-base font-semibold text-ink">Total Comanda</span>
              <span className="font-bold text-primary text-2xl tabular-nums">
                ${total.toLocaleString('es-CO')}
              </span>
            </div>

            <button
              onClick={handleSendToKitchen}
              disabled={isSubmitting || draftCart.length === 0 || !selectedTableId || isSelectedTableOccupied}
              className={`w-full min-h-[48px] py-3.5 px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                draftCart.length === 0 || !selectedTableId || isSelectedTableOccupied
                  ? 'bg-surface-muted text-ink-subtle border border-line cursor-not-allowed'
                  : 'bg-primary hover:bg-primary-hover active:bg-primary-active text-white cursor-pointer shadow-xs'
              }`}
            >
              <Send className="w-4 h-4" />
              {isSubmitting ? 'Enviando comanda a cocina...' : 'Confirmar y Enviar a Cocina'}
            </button>
          </div>
        </div>
      </div>

      {/* Item Modification / Kitchen Note Modal */}
      {activeItemNoteModal !== null && (
        <div className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface w-full max-w-md rounded-2xl p-6 border border-line shadow-2xl">
            <h3 className="font-semibold text-base text-ink mb-1">
              Nota de preparación
            </h3>
            <p className="text-xs text-ink-muted mb-3">
              Indique términos de cocción o especificaciones para cocina.
            </p>

            <input
              type="text"
              value={tempItemNote}
              onChange={(e) => setTempItemNote(e.target.value)}
              placeholder="Ej. Término medio, sin cebolla, salsa aparte..."
              className="ml-input w-full px-3.5 py-2.5 text-sm rounded-2xl"
              autoFocus
            />

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                onClick={() => setActiveItemNoteModal(null)}
                className="px-4 py-2 rounded-xl border border-line-strong text-xs font-semibold text-ink hover:bg-surface-soft cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={saveItemNote}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-xs font-semibold text-white cursor-pointer"
              >
                Guardar Nota
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barra flotante de acceso a comanda en móviles */}
      {draftCart.length > 0 && (
        <div className="lg:hidden fixed bottom-4 inset-x-4 z-40 bg-ink text-white rounded-2xl p-3.5 shadow-[0_12px_36px_rgba(69,3,28,0.45)] border border-white/15 flex items-center justify-between animate-fadeIn">
          <div>
            <div className="text-xs text-surface-blush">
              {draftCart.reduce((s, i) => s + i.quantity, 0)} {draftCart.reduce((s, i) => s + i.quantity, 0) === 1 ? 'producto' : 'productos'}
            </div>
            <div className="text-base font-bold text-white tabular-nums">
              ${total.toLocaleString('es-CO')}
            </div>
          </div>
          <button
            onClick={() => {
              const el = document.getElementById('order-cart-panel');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Ver Comanda</span>
          </button>
        </div>
      )}

      {/* Modal de Detalle de Platos */}
      <FoodDetailModal
        isOpen={is3DModalOpen}
        initialDishIndex={active3DDishIdx}
        onClose={() => setIs3DModalOpen(false)}
        onSelectDishCategory={(cat) => setSelectedCategory(cat as ProductCategory)}
      />
    </div>
  );
};
