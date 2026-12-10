import React, { useState, useRef, useMemo } from 'react';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import { api, ApiError } from '../services/apiClient.ts';
import { FoodPlateShowcase } from './showcase/FoodPlateShowcase.tsx';
import { FoodDetailModal } from './showcase/FoodDetailModal.tsx';
import { PLATES_CATALOG, PlateMeta } from '../data/platesCatalog.ts';
import { OptimizedImage } from './ui/OptimizedImage.tsx';
import { BrandLogo } from './ui/BrandLogo.tsx';
import { HeroCulinaryBackdrop, PanelOrderWatermark } from './ui/CulinaryDecor.tsx';
import {
  ShieldCheck,
  UserCheck,
  ChefHat,
  LogIn,
  Lock,
  User,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  UtensilsCrossed,
  ShoppingBag,
  MousePointerClick,
  X,
  Eye,
  EyeOff,
  KeyRound,
  LifeBuoy,
  Send,
} from 'lucide-react';

type LoginTab = 'credentials' | 'token' | 'recover';
type TokenSubMode = 'request' | 'redeem';
type RecoverSubMode = 'request' | 'confirm';

interface GuideSlideItem {
  id: string;
  code: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  tab: LoginTab;
  ctaLabel: string;
  steps?: { title: string; detail: string }[];
  roles?: { name: string; desc: string; kind: 'mesero' | 'cocina' | 'admin' }[];
}

const GUIDE_SLIDES: GuideSlideItem[] = [
  {
    id: 'credentials',
    code: '01',
    shortLabel: 'Credenciales',
    title: 'Ingreso con usuario y contraseña',
    subtitle:
      'Autenticación directa y segura mediante contraseña cifrada con bcrypt y sesión HttpOnly.',
    tab: 'credentials',
    ctaLabel: 'Abrir inicio de sesión',
    steps: [
      {
        title: '1. Abre el panel de acceso',
        detail: 'Pulsa "Iniciar Sesión" en la portada para abrir el formulario seguro.',
      },
      {
        title: '2. Verifica tu contraseña',
        detail: 'Ingresa tu usuario asignado y usa el icono del ojo para confirmar tu clave antes de entrar.',
      },
      {
        title: '3. Entrada directa a tu estación',
        detail: 'Los platos que hayas preseleccionado en la vitrina se conservan en tu comanda.',
      },
    ],
  },
  {
    id: 'token',
    code: '02',
    shortLabel: 'Token Admin',
    title: 'Inicio de sesión por Token aprobado',
    subtitle:
      'Pensado para personal administrativo o accesos temporales autorizados en tiempo real por el Administrador.',
    tab: 'token',
    ctaLabel: 'Solicitar o usar Token',
    steps: [
      {
        title: '1. Envía tu solicitud',
        detail: 'En la pestaña "Token Acceso", escribe tu usuario y el motivo de ingreso.',
      },
      {
        title: '2. Aprobación del Administrador',
        detail: 'El Administrador aprueba la solicitud en su panel y te entrega el token MLK-XXXX-XXXX (válido 15 min).',
      },
      {
        title: '3. Canje de un solo uso',
        detail: 'Ingresa el código recibido en "Ya tengo Token" para iniciar sesión de inmediato.',
      },
    ],
  },
  {
    id: 'recover',
    code: '03',
    shortLabel: 'Recuperar',
    title: 'Recuperación segura de contraseña',
    subtitle:
      'Restablece tu acceso sin depender de correos externos gracias a la validación supervisada por Administración.',
    tab: 'recover',
    ctaLabel: 'Recuperar mi contraseña',
    steps: [
      {
        title: '1. Solicita un código temporal',
        detail: 'Ingresa tu nombre de usuario en la pestaña "Recuperar" para registrar la petición.',
      },
      {
        title: '2. Recibe el código del Admin',
        detail: 'El Administrador genera un código temporal de 6 caracteres válido por 15 minutos.',
      },
      {
        title: '3. Define tu nueva clave',
        detail: 'Ingresa el código, escribe tu nueva contraseña (mínimo 8 caracteres) y vuelve a entrar.',
      },
    ],
  },
  {
    id: 'stations',
    code: '04',
    shortLabel: 'Estaciones',
    title: 'Módulos diseñados para cada rol',
    subtitle:
      'Cada integrante del restaurante accede únicamente a las herramientas autorizadas para su turno.',
    tab: 'credentials',
    ctaLabel: 'Entrar a mi estación',
    roles: [
      {
        name: 'Mesero POS',
        desc: 'Control en vivo de mesas libres/ocupadas, toma de comandas y entrega de pedidos.',
        kind: 'mesero',
      },
      {
        name: 'Cocina KDS',
        desc: 'Monitor de preparación por estación y notificación inmediata de platos listos.',
        kind: 'cocina',
      },
      {
        name: 'Administrador',
        desc: 'Gestión de menú, mesas, personal, aprobación de tokens y snapshots del sistema.',
        kind: 'admin',
      },
    ],
  },
];

export const LoginView: React.FC = () => {
  const { login, loginWithToken, draftCart } = useRestaurant();

  const [selectedPlateIdx, setSelectedPlateIdx] = useState(0);
  const [is3DModalOpen, setIs3DModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<LoginTab>('credentials');

  // Credenciales
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Token de acceso
  const [tokenSubMode, setTokenSubMode] = useState<TokenSubMode>('request');
  const [tokenUsername, setTokenUsername] = useState('');
  const [tokenReason, setTokenReason] = useState('');
  const [accessTokenInput, setAccessTokenInput] = useState('');

  // Recuperar contraseña
  const [recoverSubMode, setRecoverSubMode] = useState<RecoverSubMode>('request');
  const [recoverUsername, setRecoverUsername] = useState('');
  const [recoverCode, setRecoverCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Estados de feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Carrusel de guía interactiva
  const [activeGuideSlide, setActiveGuideSlide] = useState(0);

  const guideSectionRef = useRef<HTMLDivElement>(null);

  const currentGuide = GUIDE_SLIDES[activeGuideSlide] || GUIDE_SLIDES[0];
  const prevGuideSlide = () =>
    setActiveGuideSlide((prev) => (prev - 1 + GUIDE_SLIDES.length) % GUIDE_SLIDES.length);
  const nextGuideSlide = () =>
    setActiveGuideSlide((prev) => (prev + 1) % GUIDE_SLIDES.length);

  const openLoginModal = (tab: LoginTab = 'credentials') => {
    setError(null);
    setSuccessMsg(null);
    setActiveTab(tab);
    setIsLoginModalOpen(true);
  };

  const handleTabChange = (tab: LoginTab) => {
    setError(null);
    setSuccessMsg(null);
    setActiveTab(tab);
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!username.trim()) {
      setError('Por favor ingresa tu nombre de usuario.');
      return;
    }
    if (!password) {
      setError('Por favor ingresa tu contraseña.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await login(username.trim(), password);
      if (!res.success) {
        setError(res.message || 'Credenciales inválidas o cuenta desactivada.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestAccessToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!tokenUsername.trim()) {
      setError('Ingresa tu nombre de usuario para solicitar el token.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.auth.requestAccessToken(tokenUsername.trim(), tokenReason.trim());
      setSuccessMsg(res.mensaje);
      setTokenReason('');
      setTokenSubMode('redeem');
    } catch (err: any) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo enviar la solicitud de acceso.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTokenLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!tokenUsername.trim() || !accessTokenInput.trim()) {
      setError('Ingresa tu usuario y el token de acceso aprobado por el administrador.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await loginWithToken(tokenUsername.trim(), accessTokenInput.trim());
      if (!res.success) {
        setError(res.message || 'Token de acceso inválido o expirado.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!recoverUsername.trim()) {
      setError('Ingresa el nombre de usuario de la cuenta a recuperar.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.auth.requestPasswordReset(recoverUsername.trim());
      setSuccessMsg(res.mensaje);
      setRecoverSubMode('confirm');
    } catch (err: any) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo registrar la solicitud de recuperación.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!recoverUsername.trim() || !recoverCode.trim()) {
      setError('Ingresa tu usuario y el código temporal entregado por el administrador.');
      return;
    }
    if (newPassword.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.auth.confirmPasswordReset(
        recoverUsername.trim(),
        recoverCode.trim(),
        newPassword
      );
      setUsername(recoverUsername.trim());
      setPassword('');
      setRecoverCode('');
      setNewPassword('');
      setActiveTab('credentials');
      setSuccessMsg(res.mensaje);
    } catch (err: any) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo restablecer la contraseña.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePlate3DClick = (idx: number, _plate: PlateMeta) => {
    setSelectedPlateIdx(idx);
    setIs3DModalOpen(true);
  };

  const draftItemsCount = useMemo(
    () => draftCart.reduce((acc, i) => acc + i.quantity, 0),
    [draftCart]
  );
  const activePlate = PLATES_CATALOG[selectedPlateIdx] || PLATES_CATALOG[0];

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col justify-between selection:bg-accent selection:text-white">
      {/* =====================================================================
          1. PORTADA HERO PRINCIPAL (LIMPIA, SIN BOTONES DUPLICADOS NI BARRA REDUNDANTE)
         ===================================================================== */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
        <section
          className="mesalink-hero-gradient relative w-full min-h-[82vh] rounded-[28px] sm:rounded-[32px] overflow-hidden flex flex-col justify-between gap-6 lg:gap-8 p-5 sm:p-8 lg:p-11 select-none shadow-[var(--shadow-elevated)] border border-white/15"
        >
          {/* Fondo dinámico vectorial con trazos culinarios y de pedidos */}
          <HeroCulinaryBackdrop />

          {/* Top Navigation Bar inside Hero */}
          <header className="relative z-20 flex items-center justify-between gap-3 pt-0.5 sm:pt-1">
            <div className="flex items-center gap-3.5 flex-wrap">
              <BrandLogo variant="light" size="md" />
              <span className="hidden md:inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-ink/35 backdrop-blur-md border border-white/25 text-white text-xs font-semibold shadow-xs">
                <MousePointerClick className="w-3.5 h-3.5 text-surface-blush" />
                Haz clic en cualquier plato para ver sus productos
              </span>
            </div>

            <div className="hidden xl:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-ink/35 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white/95">
              <span className="w-2 h-2 rounded-full bg-primary-vibrant animate-pulse" />
              <span>Salón · Cocina KDS · POS</span>
            </div>
          </header>

          {/* Desktop Food Plates Showcase en flujo normal (evita solapamientos con cabecera y tarjeta inferior) */}
          <div className="hidden lg:flex relative z-20 my-auto py-2">
            <FoodPlateShowcase
              variant="hero"
              activeDishIndex={selectedPlateIdx}
              onDishChange={(idx) => setSelectedPlateIdx(idx)}
              onPlateClick={handlePlate3DClick}
            />
          </div>

          {/* Carrusel táctil de Platos en Mobile (situado arriba del texto para evitar solapamiento) */}
          <div className="lg:hidden relative z-20 my-auto py-3 w-full">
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

          {/* Lower-Middle Editorial Headline + Right Glass Action Card */}
          <div className="relative z-20 mt-2 lg:mt-0 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
            <div className="lg:col-span-7">
              <h1
                style={{ fontFamily: "'Nunito', 'Plus Jakarta Sans', sans-serif" }}
                className="font-extrabold text-white drop-shadow-[0_6px_28px_rgba(69,3,28,0.38)] text-4xl sm:text-5xl lg:text-[5.25rem] leading-[0.98] tracking-[-0.03em]"
              >
                Todo en uno
                <br />
                para tu cocina
              </h1>
              {/* Trazo gráfico sutil de acento bajo el titular */}
              <div className="mt-4 hidden lg:flex items-center gap-2">
                <span className="h-1.5 w-20 rounded-full bg-gradient-to-r from-surface-blush via-primary-vibrant to-transparent" />
                <span className="h-1.5 w-3 rounded-full bg-surface-blush/80" />
              </div>

              <p className="text-white/95 text-sm sm:text-base lg:text-lg font-normal leading-[1.35] max-w-sm mt-3 lg:hidden">
                Un solo sistema para tus pedidos, mesas y gestión administrativa.
              </p>
              <div className="flex items-center gap-2.5 mt-4 lg:hidden">
                <button
                  type="button"
                  onClick={() => setIs3DModalOpen(true)}
                  className="flex-1 py-3 px-3.5 rounded-xl bg-surface text-secondary hover:bg-surface-soft text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  <UtensilsCrossed className="w-4 h-4 shrink-0" />
                  <span className="truncate">Ver Platos & Pedir</span>
                </button>
                <button
                  type="button"
                  onClick={() => openLoginModal('credentials')}
                  className="flex-1 py-3 px-3.5 rounded-xl bg-ink/50 hover:bg-ink/70 backdrop-blur-md border border-white/35 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span className="truncate">Iniciar Sesión</span>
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
                    type="button"
                    onClick={() => setIs3DModalOpen(true)}
                    className="px-5 py-3 rounded-xl bg-surface text-secondary hover:bg-surface-soft hover:-translate-y-0.5 text-xs font-bold flex items-center gap-2 transition-all shadow-[0_8px_22px_rgba(69,3,28,0.28)] cursor-pointer"
                  >
                    <UtensilsCrossed className="w-4 h-4" />
                    <span>Ver Platos & Pedir</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openLoginModal('credentials')}
                    className="px-5 py-3 rounded-xl bg-ink/60 hover:bg-ink/80 hover:-translate-y-0.5 backdrop-blur-md border border-white/35 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 text-surface-blush" />
                    <span>Iniciar Sesión</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar inside Hero */}
          <div className="relative z-20 mt-4 lg:mt-8 pt-3 border-t border-white/15 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => guideSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="px-4 py-2 rounded-full bg-ink/35 hover:bg-ink/55 backdrop-blur-md border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5 text-surface-blush" />
              <span>Instrucciones de Acceso</span>
            </button>

            <button
              type="button"
              onClick={() => setIs3DModalOpen(true)}
              className="px-4 py-2 rounded-full bg-ink/60 hover:bg-ink/80 backdrop-blur-md border border-surface-blush/35 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Pedido ({draftItemsCount})</span>
            </button>
          </div>
        </section>
      </div>

      {/* =====================================================================
          2. PANEL INTERACTIVO DESLIZABLE — ESTILO MESALINK (DEGRADADO + LIENZO CÁLIDO)
         ===================================================================== */}
      <div
        ref={guideSectionRef}
        className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14"
      >
        <section className="space-y-6">
          {/* Encabezado compacto + selector rápido de fichas */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="ml-eyebrow inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Portal Operativo · MesaLink POS
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight mt-1">
                Guía interactiva de acceso y roles
              </h2>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl sm:rounded-full bg-surface border border-line shadow-xs self-start md:self-auto">
              {GUIDE_SLIDES.map((slide, idx) => {
                const active = idx === activeGuideSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveGuideSlide(idx)}
                    className={`px-3.5 py-1.5 rounded-xl sm:rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-primary text-white shadow-xs'
                        : 'text-ink-muted hover:text-secondary hover:bg-surface-soft'
                    }`}
                  >
                    {slide.code} · {slide.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ficha Deslizable Dual */}
          <div className="rounded-[28px] overflow-hidden border border-line bg-surface shadow-[var(--shadow-elevated)] grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
            {/* Lado izquierdo: Degradado oficial MesaLink con marca de agua vectorial */}
            <div
              className="mesalink-panel-gradient lg:col-span-5 p-7 sm:p-10 text-white flex flex-col justify-between gap-8 relative overflow-hidden"
            >
              <PanelOrderWatermark />
              <div className="flex items-center justify-between gap-3">
                <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[11px] font-semibold tracking-wide">
                  Ficha {currentGuide.code} de 0{GUIDE_SLIDES.length}
                </span>
                <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center">
                  {currentGuide.id === 'credentials' && <LogIn className="w-4 h-4 text-white" />}
                  {currentGuide.id === 'token' && <KeyRound className="w-4 h-4 text-white" />}
                  {currentGuide.id === 'recover' && <LifeBuoy className="w-4 h-4 text-white" />}
                  {currentGuide.id === 'stations' && <ShieldCheck className="w-4 h-4 text-white" />}
                </div>
              </div>

              <div key={`left-${currentGuide.id}`} className="space-y-3">
                <h3 className="text-2xl sm:text-3xl font-medium leading-tight tracking-tight text-white">
                  {currentGuide.title}
                </h3>
                <p className="text-sm text-white/90 leading-relaxed">
                  {currentGuide.subtitle}
                </p>
              </div>

              {/* Flechas de navegación + indicadores */}
              <div className="flex items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={prevGuideSlide}
                    aria-label="Ficha anterior"
                    className="w-10 h-10 rounded-full bg-white/20 hover:bg-surface text-white hover:text-secondary border border-white/30 flex items-center justify-center transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextGuideSlide}
                    aria-label="Siguiente ficha"
                    className="w-10 h-10 rounded-full bg-white/20 hover:bg-surface text-white hover:text-secondary border border-white/30 flex items-center justify-center transition-all cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {GUIDE_SLIDES.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveGuideSlide(idx)}
                      aria-label={`Ir a ficha ${slide.code}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === activeGuideSlide
                          ? 'w-7 bg-surface-blush'
                          : 'w-2 bg-white/40 hover:bg-white/75'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Lado derecho: Contenido interactivo de la ficha activa */}
            <div
              key={`right-${currentGuide.id}`}
              className="lg:col-span-7 p-7 sm:p-10 bg-surface flex flex-col justify-between gap-8"
            >
              {currentGuide.steps && (
                <div className="space-y-3.5">
                  {currentGuide.steps.map((step, sIdx) => (
                    <div
                      key={step.title}
                      className="p-4 rounded-2xl bg-gradient-to-r from-canvas to-surface border border-line hover:border-secondary-border hover:shadow-sm transition-all flex items-start gap-3.5"
                    >
                      <span className="w-7 h-7 rounded-xl bg-surface-soft border border-secondary-border text-secondary text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                        0{sIdx + 1}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-ink">{step.title}</div>
                        <p className="text-xs sm:text-[13px] text-ink-muted mt-1 leading-relaxed">
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {currentGuide.roles && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {currentGuide.roles.map((r) => (
                    <div
                      key={r.name}
                      className="p-4 rounded-2xl bg-surface-soft border border-secondary-border flex flex-col gap-3"
                    >
                      <div className="w-9 h-9 rounded-xl bg-surface text-secondary border border-secondary-border flex items-center justify-center shadow-2xs">
                        {r.kind === 'mesero' && <UserCheck className="w-4 h-4" />}
                        {r.kind === 'cocina' && <ChefHat className="w-4 h-4" />}
                        {r.kind === 'admin' && <ShieldCheck className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-ink">{r.name}</div>
                        <p className="text-xs text-ink-muted mt-1 leading-relaxed">{r.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openLoginModal(currentGuide.tab)}
                  className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-xs font-semibold inline-flex items-center gap-2 transition-all shadow-xs cursor-pointer"
                >
                  <span>{currentGuide.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={nextGuideSlide}
                  className="px-4 py-2 rounded-xl bg-canvas hover:bg-surface-soft text-ink-muted hover:text-secondary border border-line-strong text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Siguiente ficha</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* =====================================================================
          3. MODAL DE INICIO DE SESIÓN (CREDENCIALES + OJITO, TOKEN, RECUPERACIÓN)
         ===================================================================== */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-surface rounded-2xl max-w-md w-full max-h-[92dvh] flex flex-col border border-line relative shadow-2xl overflow-hidden">
            <div className="p-6 sm:px-7 sm:pt-6 sm:pb-4 border-b border-line shrink-0">
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(false)}
                aria-label="Cerrar ventana de inicio de sesión"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-surface-soft text-secondary flex items-center justify-center hover:bg-secondary hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="text-xl font-semibold text-ink pr-10">Acceso a MesaLink POS</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Autenticación de personal operativo y administración.
              </p>

              {/* Pestañas */}
              <div className="grid grid-cols-3 gap-1.5 mt-4 p-1 bg-canvas rounded-xl border border-line">
                <button
                  type="button"
                  onClick={() => handleTabChange('credentials')}
                  className={`py-2 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    activeTab === 'credentials'
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Credenciales
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('token')}
                  className={`py-2 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    activeTab === 'token'
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Token Acceso
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('recover')}
                  className={`py-2 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    activeTab === 'recover'
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Recuperar
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-7 overflow-y-auto overscroll-contain space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-danger-soft border border-danger-border text-danger text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 rounded-xl bg-success-soft border border-success-border text-success text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* PESTAÑA 1: CREDENCIALES CON OJITO */}
              {activeTab === 'credentials' && (
                <form onSubmit={handleCredentialsSubmit} autoComplete="off" className="space-y-3.5">
                  <div>
                    <label className="ml-label block mb-1">Usuario</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Ingresa tu nombre de usuario"
                        className="ml-input w-full pl-10 pr-4 py-3 rounded-xl text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="ml-label block">Contraseña</label>
                      <button
                        type="button"
                        onClick={() => handleTabChange('recover')}
                        className="text-[11px] font-semibold text-accent hover:text-accent-hover hover:underline cursor-pointer"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Ingresa tu contraseña"
                        className="ml-input w-full pl-10 pr-11 py-3 rounded-xl text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                        title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-soft transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[48px] py-3.5 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-sm font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Verificando...
                      </>
                    ) : (
                      <>
                        <LogIn className="w-4 h-4" />
                        Iniciar Sesión
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* PESTAÑA 2: INICIO DE SESIÓN POR TOKEN CON APROBACIÓN ADMIN */}
              {activeTab === 'token' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setTokenSubMode('request');
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        tokenSubMode === 'request'
                          ? 'bg-surface-soft border-secondary text-secondary'
                          : 'bg-surface border-line text-ink-muted hover:text-ink'
                      }`}
                    >
                      1. Solicitar Token
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setTokenSubMode('redeem');
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        tokenSubMode === 'redeem'
                          ? 'bg-surface-soft border-secondary text-secondary'
                          : 'bg-surface border-line text-ink-muted hover:text-ink'
                      }`}
                    >
                      2. Ya tengo Token
                    </button>
                  </div>

                  {tokenSubMode === 'request' ? (
                    <form onSubmit={handleRequestAccessToken} className="space-y-3.5">
                      <p className="text-xs text-ink-muted leading-relaxed">
                        Envía una solicitud de acceso. El <strong className="text-ink">Administrador</strong> deberá aprobarla desde su panel para generarte un token temporal de ingreso.
                      </p>
                      <div>
                        <label className="ml-label block mb-1">
                          Usuario registrado
                        </label>
                        <input
                          type="text"
                          required
                          value={tokenUsername}
                          onChange={(e) => setTokenUsername(e.target.value)}
                          placeholder="Ej. carlos_m o admin"
                          className="ml-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                        />
                      </div>
                      <div>
                        <label className="ml-label block mb-1">
                          Motivo de acceso (opcional)
                        </label>
                        <input
                          type="text"
                          maxLength={200}
                          value={tokenReason}
                          onChange={(e) => setTokenReason(e.target.value)}
                          placeholder="Ej. Turno tarde / Revisión administrativa"
                          className="ml-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full min-h-[46px] py-3 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                      >
                        {isSubmitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        Enviar Solicitud al Administrador
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleTokenLoginSubmit} className="space-y-3.5">
                      <p className="text-xs text-ink-muted leading-relaxed">
                        Ingresa tu usuario y el token aprobado por el Administrador (válido por 15 minutos, un solo uso).
                      </p>
                      <div>
                        <label className="ml-label block mb-1">Usuario</label>
                        <input
                          type="text"
                          required
                          value={tokenUsername}
                          onChange={(e) => setTokenUsername(e.target.value)}
                          placeholder="Ingresa tu usuario"
                          className="ml-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                        />
                      </div>
                      <div>
                        <label className="ml-label block mb-1">
                          Token de Acceso
                        </label>
                        <input
                          type="text"
                          required
                          value={accessTokenInput}
                          onChange={(e) => setAccessTokenInput(e.target.value.toUpperCase())}
                          placeholder="MLK-XXXX-XXXX"
                          className="ml-input w-full px-3.5 py-2.5 rounded-xl text-sm font-mono tracking-wider uppercase"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full min-h-[46px] py-3 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                      >
                        {isSubmitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <KeyRound className="w-4 h-4" />
                        )}
                        Entrar con Token
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* PESTAÑA 3: RECUPERAR CONTRASEÑA */}
              {activeTab === 'recover' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setRecoverSubMode('request');
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        recoverSubMode === 'request'
                          ? 'bg-surface-soft border-secondary text-secondary'
                          : 'bg-surface border-line text-ink-muted hover:text-ink'
                      }`}
                    >
                      1. Solicitar Código
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setRecoverSubMode('confirm');
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        recoverSubMode === 'confirm'
                          ? 'bg-surface-soft border-secondary text-secondary'
                          : 'bg-surface border-line text-ink-muted hover:text-ink'
                      }`}
                    >
                      2. Cambiar Clave
                    </button>
                  </div>

                  {recoverSubMode === 'request' ? (
                    <form onSubmit={handleRequestPasswordReset} className="space-y-3.5">
                      <p className="text-xs text-ink-muted leading-relaxed">
                        Solicita un código temporal al Administrador para restablecer tu contraseña de forma segura.
                      </p>
                      <div>
                        <label className="ml-label block mb-1">Usuario</label>
                        <input
                          type="text"
                          required
                          value={recoverUsername}
                          onChange={(e) => setRecoverUsername(e.target.value)}
                          placeholder="Ingresa tu nombre de usuario"
                          className="ml-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full min-h-[46px] py-3 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                      >
                        {isSubmitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <LifeBuoy className="w-4 h-4" />
                        )}
                        Solicitar Recuperación
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleConfirmPasswordReset} className="space-y-3.5">
                      <div>
                        <label className="ml-label block mb-1">Usuario</label>
                        <input
                          type="text"
                          required
                          value={recoverUsername}
                          onChange={(e) => setRecoverUsername(e.target.value)}
                          placeholder="Tu nombre de usuario"
                          className="ml-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                        />
                      </div>
                      <div>
                        <label className="ml-label block mb-1">
                          Código entregado por el Administrador
                        </label>
                        <input
                          type="text"
                          required
                          value={recoverCode}
                          onChange={(e) => setRecoverCode(e.target.value.toUpperCase())}
                          placeholder="Ej. A1B2C3"
                          className="ml-input w-full px-3.5 py-2.5 rounded-xl text-sm font-mono uppercase tracking-wider"
                        />
                      </div>
                      <div>
                        <label className="ml-label block mb-1">
                          Nueva Contraseña (mín. 8 caracteres)
                        </label>
                        <div className="relative">
                          <input
                            type={showNewPassword ? 'text' : 'password'}
                            required
                            minLength={8}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Nueva contraseña segura"
                            className="ml-input w-full pl-3.5 pr-11 py-2.5 rounded-xl text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword((prev) => !prev)}
                            aria-label={showNewPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-soft cursor-pointer"
                          >
                            {showNewPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full min-h-[46px] py-3 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                      >
                        {isSubmitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        Guardar Nueva Contraseña
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <FoodDetailModal
        isOpen={is3DModalOpen}
        onClose={() => setIs3DModalOpen(false)}
        initialDishIndex={selectedPlateIdx}
      />
    </div>
  );
};
