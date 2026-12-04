import React, { useState, useEffect, useRef } from 'react';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import { FoodDetailModal } from './showcase/FoodDetailModal.tsx';
import { OptimizedImage } from './ui/OptimizedImage.tsx';
import { BrandLogo } from './ui/BrandLogo.tsx';
import {
  UtensilsCrossed,
  ChefHat,
  LayoutGrid,
  PlusCircle,
  ClipboardList,
  BookOpen,
  Users,
  LogOut,
  ChevronDown,
  Sparkles,
  Flame,
  ShieldCheck,
  Check,
  Sliders,
  Settings,
  GitBranch,
  Play,
} from 'lucide-react';

export const Navbar: React.FC = React.memo(() => {
  const {
    currentUser,
    orders,
    tables,
    activeView,
    setActiveView,
    logout,
    getTableStatus,
    draftCart,
  } = useRestaurant();

  const [profilePanelOpen, setProfilePanelOpen] = useState(false);
  const [is3DModalOpen, setIs3DModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfilePanelOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfilePanelOpen(false);
      }
    };

    if (profilePanelOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profilePanelOpen]);

  if (!currentUser) return null;

  const occupiedCount = tables.filter((t) => getTableStatus(t.id) === 'Ocupada').length;
  const availableCount = tables.length - occupiedCount;
  const kitchenActiveCount = orders.filter(
    (o) => o.status === 'Pendiente' || o.status === 'En preparación'
  ).length;
  const readyCount = orders.filter((o) => o.status === 'Listo').length;
  const draftCount = draftCart.reduce((acc, i) => acc + i.quantity, 0);

  const role = currentUser.role;

  const isSettingsActive =
    activeView === 'menu' ||
    activeView === 'gestion-mesas' ||
    activeView === 'usuarios' ||
    activeView === 'versionamiento';

  return (
    <>
      <header className="bg-[#FAF8F5]/90 backdrop-blur-xl text-[#292524] border-b border-[#E7E5E4] sticky top-0 z-40">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between min-h-[48px] gap-4">
          {/* Left: Clean Editorial Brand + Quiet Live Summary */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveView(role === 'cocinero' ? 'cocina' : 'mesas')}
              className="flex items-center gap-3 text-left group focus:outline-none cursor-pointer"
              title="Ir a la portada principal"
            >
              <BrandLogo />
            </button>

            <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-[#E7E5E4] text-xs text-[#57534E]">
              <span className="w-2 h-2 rounded-full bg-[#15803D]" />
              <span>{availableCount} mesas libres</span>
              {readyCount > 0 && (
                <span className="ml-2 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] font-medium">
                  {readyCount} {readyCount === 1 ? 'listo' : 'listos'}
                </span>
              )}
            </div>
          </div>

          {/* Center: Balanced Pill Navigation */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-1 bg-[#F5F5F4] p-1.5 rounded-full border border-[#E7E5E4]"
          >
            {(role === 'mesero' || role === 'administrador') && (
              <>
                <button
                  onClick={() => setActiveView('mesas')}
                  className={`px-4 py-2 rounded-full text-xs font-medium tracking-[0.01em] flex items-center gap-2 transition-all cursor-pointer ${
                    activeView === 'mesas'
                      ? 'bg-[#C2410C] text-white shadow-xs'
                      : 'text-[#57534E] hover:text-[#292524] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Portada & Salón</span>
                </button>

                <button
                  onClick={() => setActiveView('nuevo-pedido')}
                  className={`px-4 py-2 rounded-full text-xs font-medium tracking-[0.01em] flex items-center gap-2 transition-all cursor-pointer ${
                    activeView === 'nuevo-pedido'
                      ? 'bg-[#C2410C] text-white shadow-xs'
                      : 'text-[#57534E] hover:text-[#292524] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Nuevo Pedido</span>
                  {draftCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium leading-none ${
                        activeView === 'nuevo-pedido'
                          ? 'bg-white text-[#C2410C]'
                          : 'bg-[#C2410C] text-white'
                      }`}
                    >
                      {draftCount}
                    </span>
                  )}
                </button>
              </>
            )}

            {(role === 'cocinero' || role === 'administrador') && (
              <button
                onClick={() => setActiveView('cocina')}
                className={`px-4 py-2 rounded-full text-xs font-medium tracking-[0.01em] flex items-center gap-2 transition-all cursor-pointer ${
                  activeView === 'cocina'
                    ? 'bg-[#C2410C] text-white shadow-xs'
                    : 'text-[#57534E] hover:text-[#292524] hover:bg-[#FFFFFF]'
                }`}
              >
                <ChefHat className="w-3.5 h-3.5" />
                <span>KDS Cocina</span>
                {kitchenActiveCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium leading-none ${
                      activeView === 'cocina'
                        ? 'bg-white text-[#C2410C]'
                        : 'bg-[#E7E5E4] text-[#292524]'
                    }`}
                  >
                    {kitchenActiveCount}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={() => setActiveView('pedidos')}
              className={`px-4 py-2 rounded-full text-xs font-medium tracking-[0.01em] flex items-center gap-2 transition-all cursor-pointer ${
                activeView === 'pedidos'
                  ? 'bg-[#C2410C] text-white shadow-xs'
                  : 'text-[#57534E] hover:text-[#292524] hover:bg-[#FFFFFF]'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Pedidos</span>
            </button>

            {isSettingsActive && (
              <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFFFFF] text-[#292524] text-xs font-medium border border-[#E7E5E4]">
                <Sliders className="w-3.5 h-3.5 text-[#C2410C]" />
                <span>
                  {activeView === 'menu' && 'Menú'}
                  {activeView === 'gestion-mesas' && 'Mesas'}
                  {activeView === 'usuarios' && 'Personal'}
                  {activeView === 'versionamiento' && 'Versiones'}
                </span>
              </div>
            )}
          </nav>

          {/* Right: Platos Menu Trigger + Profile Pill */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              onClick={() => setIs3DModalOpen(true)}
              className="p-2 sm:px-4 sm:py-2 rounded-full bg-[#FFF7ED] hover:bg-[#C2410C] text-[#C2410C] hover:text-white border border-[#FDBA74]/40 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
              title="Explorar platos gourmet del menú"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Platos Menú</span>
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setProfilePanelOpen(!profilePanelOpen)}
                className={`flex items-center gap-2 py-1.5 pl-2 pr-3 rounded-full transition-all border cursor-pointer ${
                  profilePanelOpen
                    ? 'bg-[#FFF7ED] border-[#C2410C]'
                    : 'bg-[#FFFFFF] hover:bg-[#FFF7ED]/70 border-[#E7E5E4]'
                }`}
                title="Abrir perfil y administración"
                aria-expanded={profilePanelOpen}
              >
                <div className="w-7 h-7 rounded-full overflow-hidden border border-[#E7E5E4] shrink-0">
                  <OptimizedImage
                    src={currentUser.avatar || '/assets/dishes/avatar.svg'}
                    alt={currentUser.name}
                    width={28}
                    height={28}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="hidden sm:inline text-xs font-medium text-[#292524]">
                  {currentUser.name}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#78716C] transition-transform duration-200 ${
                    profilePanelOpen ? 'rotate-180 text-[#C2410C]' : ''
                  }`}
                />
              </button>

              {profilePanelOpen && (
                <>
                  {/* Backdrop táctil en móvil para cerrar al tocar fuera */}
                  <div
                    className="sm:hidden fixed inset-0 top-[64px] bg-[#292524]/25 z-[55]"
                    onClick={() => setProfilePanelOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    style={{
                      boxShadow:
                        'rgba(194, 65, 12, 0.12) 0px 12px 32px 0px, rgba(41, 37, 36, 0.08) 0px 2px 8px 0px',
                    }}
                    className="fixed inset-x-4 top-[68px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-80 max-w-none sm:max-w-sm max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain bg-[#FFFFFF] border border-[#E7E5E4] rounded-2xl z-[60] divide-y divide-[#E7E5E4]"
                  >
                    <div className="p-4 bg-[#FFF7ED]/70">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden border border-[#C2410C]/30 shrink-0">
                          <OptimizedImage
                            src={currentUser.avatar || '/assets/dishes/avatar.svg'}
                            alt={currentUser.name}
                            width={40}
                            height={40}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-[#292524] text-sm truncate">
                            {currentUser.name}
                          </div>
                          <div className="text-xs text-[#57534E] truncate">
                            @{currentUser.username}
                          </div>
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.04em] px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#C2410C] border border-[#E7E5E4]">
                            <ShieldCheck className="w-3 h-3" />
                            {currentUser.role}
                          </span>
                        </div>
                      </div>
                    </div>

                    {role === 'administrador' && (
                      <div className="p-3">
                        <div className="px-2 py-1 text-[11px] font-medium text-[#57534E] uppercase tracking-[0.04em] flex items-center gap-1.5">
                          <Settings className="w-3.5 h-3.5 text-[#C2410C]" />
                          <span>Administración</span>
                        </div>

                        <div className="mt-1 space-y-1">
                          <button
                            onClick={() => {
                              setActiveView('menu');
                              setProfilePanelOpen(false);
                            }}
                            className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                              activeView === 'menu'
                                ? 'bg-[#C2410C] text-white font-medium'
                                : 'text-[#292524] hover:bg-[#FFF7ED]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <BookOpen
                                className={`w-4 h-4 ${
                                  activeView === 'menu' ? 'text-white' : 'text-[#C2410C]'
                                }`}
                              />
                              <span>Menú del Restaurante</span>
                            </div>
                            {activeView === 'menu' && <Check className="w-4 h-4 text-white" />}
                          </button>

                          <button
                            onClick={() => {
                              setActiveView('gestion-mesas');
                              setProfilePanelOpen(false);
                            }}
                            className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                              activeView === 'gestion-mesas'
                                ? 'bg-[#C2410C] text-white font-medium'
                                : 'text-[#292524] hover:bg-[#FFF7ED]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <UtensilsCrossed
                                className={`w-4 h-4 ${
                                  activeView === 'gestion-mesas' ? 'text-white' : 'text-[#C2410C]'
                                }`}
                              />
                              <span>Gestión de Mesas</span>
                            </div>
                            {activeView === 'gestion-mesas' && <Check className="w-4 h-4 text-white" />}
                          </button>

                          <button
                            onClick={() => {
                              setActiveView('usuarios');
                              setProfilePanelOpen(false);
                            }}
                            className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                              activeView === 'usuarios'
                                ? 'bg-[#C2410C] text-white font-medium'
                                : 'text-[#292524] hover:bg-[#FFF7ED]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <Users
                                className={`w-4 h-4 ${
                                  activeView === 'usuarios' ? 'text-white' : 'text-[#C2410C]'
                                }`}
                              />
                              <span>Personal y Accesos</span>
                            </div>
                            {activeView === 'usuarios' && <Check className="w-4 h-4 text-white" />}
                          </button>

                          <button
                            onClick={() => {
                              setActiveView('versionamiento');
                              setProfilePanelOpen(false);
                            }}
                            className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                              activeView === 'versionamiento'
                                ? 'bg-[#C2410C] text-white font-medium'
                                : 'text-[#292524] hover:bg-[#FFF7ED]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <GitBranch
                                className={`w-4 h-4 ${
                                  activeView === 'versionamiento' ? 'text-white' : 'text-[#C2410C]'
                                }`}
                              />
                              <span>Versionamiento & Git</span>
                            </div>
                            {activeView === 'versionamiento' && <Check className="w-4 h-4 text-white" />}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="p-2.5 bg-[#FAF8F5]">
                      <button
                        onClick={() => {
                          logout();
                          setProfilePanelOpen(false);
                        }}
                        className="w-full min-h-[40px] flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#991B1B] hover:bg-[#FEE2E2] transition-colors font-medium cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Cerrar Sesión</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Sub-bar */}
      <div className="md:hidden flex items-center justify-start sm:justify-around bg-[#FFFFFF] border-t border-[#E7E5E4] px-3 py-2 text-xs overflow-x-auto no-scrollbar gap-1.5">
        {(role === 'mesero' || role === 'administrador') && (
          <>
            <button
              onClick={() => setActiveView('mesas')}
              className={`px-3.5 py-1.5 rounded-full font-medium whitespace-nowrap ${
                activeView === 'mesas' ? 'bg-[#C2410C] text-white shadow-xs' : 'text-[#292524]'
              }`}
            >
              Salón
            </button>
            <button
              onClick={() => setActiveView('nuevo-pedido')}
              className={`px-3.5 py-1.5 rounded-full font-medium whitespace-nowrap ${
                activeView === 'nuevo-pedido' ? 'bg-[#C2410C] text-white shadow-xs' : 'text-[#292524]'
              }`}
            >
              + Pedido {draftCount > 0 ? `(${draftCount})` : ''}
            </button>
          </>
        )}
        {(role === 'cocinero' || role === 'administrador') && (
          <button
            onClick={() => setActiveView('cocina')}
            className={`px-3.5 py-1.5 rounded-full font-medium whitespace-nowrap ${
              activeView === 'cocina' ? 'bg-[#C2410C] text-white shadow-xs' : 'text-[#292524]'
            }`}
          >
            Cocina {kitchenActiveCount > 0 ? `(${kitchenActiveCount})` : ''}
          </button>
        )}
        <button
          onClick={() => setActiveView('pedidos')}
          className={`px-3.5 py-1.5 rounded-full font-medium whitespace-nowrap ${
            activeView === 'pedidos' ? 'bg-[#C2410C] text-white shadow-xs' : 'text-[#292524]'
          }`}
        >
          Pedidos
        </button>
      </div>

      </header>

      <FoodDetailModal isOpen={is3DModalOpen} onClose={() => setIs3DModalOpen(false)} />
    </>
  );
});
