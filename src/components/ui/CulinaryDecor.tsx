import React from 'react';

/**
 * Trazos vectoriales decorativos para la portada (Hero):
 * Añaden dinamismo, profundidad y narrativa visual de restaurante/pedidos
 * (campana de servicio, flujo de comanda conectada, chispas de movimiento)
 * sin saturar ni competir con el texto principal.
 */
export const HeroCulinaryBackdrop: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden z-0 select-none"
  >
    {/* Orbes de profundidad cálida para romper el degradado plano */}
    <div className="absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-[#83043D]/45 blur-[110px]" />
    <div className="absolute top-1/4 right-[-10%] w-[520px] h-[520px] rounded-full bg-[#E85D04]/40 blur-[120px]" />
    <div className="absolute -bottom-32 left-1/3 w-[420px] h-[420px] rounded-full bg-[#FDBFF2]/18 blur-[110px]" />

    {/* Trama geométrica sutil de cuadrícula editorial */}
    <svg
      className="absolute inset-0 w-full h-full opacity-[0.07]"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id="ml-hero-dots"
          x="0"
          y="0"
          width="32"
          height="32"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.25" fill="#FDBFF2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ml-hero-dots)" />
    </svg>

    {/* Curvas dinámicas de flujo de pedidos (salón -> platos -> cocina) */}
    <svg
      viewBox="0 0 1440 760"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full"
    >
      {/* Arco principal fluido que conecta el riel de platos */}
      <path
        d="M-60 365C180 185 470 435 740 275C1010 115 1235 280 1510 165"
        stroke="#FDBFF2"
        strokeOpacity="0.24"
        strokeWidth="2.5"
        strokeDasharray="8 10"
        strokeLinecap="round"
      />
      <path
        d="M-40 415C240 260 510 470 790 325C1070 180 1270 330 1500 225"
        stroke="#FFFFFF"
        strokeOpacity="0.11"
        strokeWidth="1.5"
      />

      {/* Ilustración vectorial de campana + comanda flotante (esquina superior derecha) */}
      <g transform="translate(1225 56) rotate(10)" opacity="0.22">
        <path d="M78 16L84 6" stroke="#FDBFF2" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M90 27L100 20" stroke="#FDBFF2" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M95 40L106 38" stroke="#FDBFF2" strokeWidth="4.5" strokeLinecap="round" />
        <path
          d="M22 52C22 33 36 22 54 22C72 22 86 33 86 52H22Z"
          stroke="#FDBFF2"
          strokeWidth="3"
          fill="#FFFFFF"
          fillOpacity="0.06"
        />
        <circle cx="54" cy="17" r="5" fill="#FDBFF2" />
        <path d="M14 54H94" stroke="#FDBFF2" strokeWidth="3.5" strokeLinecap="round" />
        <path
          d="M36 58H72L69 96L62 91L55 96L48 91L41 96L34 91L36 58Z"
          fill="#FDBFF2"
          fillOpacity="0.35"
          stroke="#FDBFF2"
          strokeWidth="2"
        />
        <line x1="44" y1="69" x2="64" y2="69" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="44" y1="78" x2="58" y2="78" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Silueta ilustrativa de ticket + eslabón de pedido (zona inferior izquierda sutil) */}
      <g transform="translate(36 450) rotate(-12)" opacity="0.14">
        <rect
          x="0"
          y="0"
          width="88"
          height="108"
          rx="16"
          stroke="#FDBFF2"
          strokeWidth="2.5"
          fill="#FFFFFF"
          fillOpacity="0.05"
        />
        <line x1="18" y1="28" x2="70" y2="28" stroke="#FDBFF2" strokeWidth="4" strokeLinecap="round" />
        <line x1="18" y1="46" x2="58" y2="46" stroke="#FDBFF2" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="18" y1="64" x2="64" y2="64" stroke="#FDBFF2" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="68" cy="86" r="10" stroke="#FDBFF2" strokeWidth="3" />
      </g>

      {/* Chispas vectoriales de movimiento y energía culinaria */}
      <g stroke="#FDBFF2" strokeWidth="2.4" strokeLinecap="round" opacity="0.45">
        <path d="M235 162V178M227 170H243" />
        <path d="M1140 376V390M1133 383H1147" />
        <circle cx="315" cy="135" r="3.5" fill="#FDBFF2" stroke="none" />
        <circle cx="1105" cy="148" r="4" fill="#FDBFF2" stroke="none" />
        <circle cx="940" cy="435" r="3" fill="#FFFFFF" stroke="none" />
      </g>
    </svg>

    {/* Viñeta suave inferior para garantizar legibilidad de titulares y botones */}
    <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#45031C]/55 via-[#45031C]/15 to-transparent" />
  </div>
);

/**
 * Marca de agua vectorial sutil para paneles oscuros (Guía interactiva, Snapshots).
 */
export const PanelOrderWatermark: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 220 220"
    fill="none"
    className="pointer-events-none absolute -right-10 -bottom-10 w-56 h-56 opacity-[0.13] select-none"
  >
    <path d="M155 34L165 18" stroke="#FDBFF2" strokeWidth="7" strokeLinecap="round" />
    <path d="M174 52L190 40" stroke="#FDBFF2" strokeWidth="7" strokeLinecap="round" />
    <path d="M182 74L199 70" stroke="#FDBFF2" strokeWidth="7" strokeLinecap="round" />
    <circle cx="105" cy="40" r="12" fill="#FDBFF2" />
    <path d="M44 102C44 68 70 46 105 46C140 46 166 68 166 102H44Z" fill="#FDBFF2" />
    <rect x="30" y="98" width="150" height="14" rx="7" fill="#FFFFFF" />
    <path
      d="M72 114H138L132 186L119 177L105 186L91 177L77 186L66 177L72 114Z"
      fill="#FDBFF2"
      fillOpacity="0.6"
    />
    <rect x="84" y="132" width="42" height="7" rx="3.5" fill="#45031C" />
    <rect x="84" y="148" width="30" height="7" rx="3.5" fill="#45031C" />
  </svg>
);
