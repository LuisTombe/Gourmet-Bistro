import React from 'react';

interface BrandLogoProps {
  variant?: 'default' | 'light' | 'app-icon';
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'default',
  showText = true,
  size = 'md',
}) => {
  const isLight = variant === 'light';

  const sizeDimensions = {
    sm: 'w-8 h-8 rounded-[10px]',
    md: 'w-10 h-10 rounded-[12px]',
    lg: 'w-12 h-12 rounded-[14px]',
  };

  const textSizes = {
    sm: 'text-lg',
    md: 'text-[22px]',
    lg: 'text-3xl',
  };

  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      {/* Contenedor de aplicación cuadrado redondeado granate (#45031C) con el nuevo emblema MesaLink */}
      <div
        className={`${sizeDimensions[size]} relative flex items-center justify-center shrink-0 overflow-hidden transition-transform duration-300 group-hover:scale-105 ${
          isLight
            ? 'bg-ink border border-white/25 shadow-[0_6px_18px_rgba(69,3,28,0.45)]'
            : 'bg-ink border border-secondary/40 shadow-[0_6px_16px_rgba(69,3,28,0.22)]'
        }`}
      >
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Fondo granate con brillo sutil superior */}
          <rect width="120" height="120" rx="28" fill="#45031C" />
          <path
            d="M0 0H120V46C88 54 34 54 0 46V0Z"
            fill="#83043D"
            fillOpacity="0.32"
          />

          {/* Líneas de movimiento naranjas (#E85D04) */}
          <path d="M84 22L89 13" stroke="#E85D04" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M94 31L103 24" stroke="#E85D04" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M99 43L108 41" stroke="#E85D04" strokeWidth="6.5" strokeLinecap="round" />

          {/* Recibo rosa pálido (#FDBFF2) dentado con líneas de pedido */}
          <path
            d="M40 61L76 61L72 103L65 98L58 103L51 98L44 103L38 98L33 103L40 61Z"
            fill="#FDBFF2"
          />
          <rect x="46" y="70" width="21" height="4.8" rx="2.4" fill="#83043D" />
          <rect x="45" y="79.5" width="15" height="4.8" rx="2.4" fill="#83043D" />

          {/* Base naranja de la cúpula */}
          <ellipse cx="58" cy="60" rx="34" ry="11.5" fill="#E85D04" />

          {/* Cúpula de campana de servicio granate/burdeos (o naranja en variante app-icon) */}
          <circle cx="58" cy="24" r="7.5" fill={variant === 'app-icon' ? '#E85D04' : '#83043D'} />
          <path
            d="M27 56C27 38.5 40.8 27 58 27C75.2 27 89 38.5 89 56H27Z"
            fill={variant === 'app-icon' ? '#E85D04' : '#83043D'}
          />
          {/* Borde labial */}
          <path
            d="M21 57C21 52.5 37.5 49 58 49C78.5 49 95 52.5 95 57C95 60.8 78.5 63.5 58 63.5C37.5 63.5 21 60.8 21 57Z"
            fill="#83043D"
          />
          <path
            d="M25 56C33 52.2 45 50.5 58 50.5C71 50.5 83 52.2 91 56"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeOpacity="0.92"
          />

          {/* Destello rosa pálido sobre la cúpula */}
          <path
            d="M36 47C38.5 39.5 44.5 34.5 52 32.5"
            stroke="#FDBFF2"
            strokeWidth="5.5"
            strokeLinecap="round"
          />

          {/* Cadena de eslabones naranja y granate entrelazada */}
          <g transform="translate(61 73) rotate(-30)">
            <rect
              x="-1"
              y="4"
              width="23"
              height="14"
              rx="7"
              fill="none"
              stroke="#45031C"
              strokeWidth="7.2"
            />
            <rect
              x="13"
              y="4"
              width="23"
              height="14"
              rx="7"
              fill="none"
              stroke="#45031C"
              strokeWidth="7.2"
            />
            <rect
              x="-1"
              y="4"
              width="23"
              height="14"
              rx="7"
              fill="none"
              stroke="#E85D04"
              strokeWidth="4.6"
            />
            <rect
              x="13"
              y="4"
              width="23"
              height="14"
              rx="7"
              fill="none"
              stroke="#83043D"
              strokeWidth="4.6"
            />
            <path
              d="M12 4H17C20.5 4 22 6.8 22 11"
              stroke="#E85D04"
              strokeWidth="4.6"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>

      {showText && (
        <span
          style={{ fontFamily: "'Nunito', 'Plus Jakarta Sans', sans-serif" }}
          className={`font-black ${textSizes[size]} tracking-[-0.025em] leading-none ${
            isLight ? 'text-white drop-shadow-[0_2px_8px_rgba(69,3,28,0.35)]' : 'text-ink'
          }`}
        >
          Mesa
          <span className={isLight ? 'text-[#FF8A3D]' : 'text-primary-vibrant'}>
            Link
          </span>
        </span>
      )}
    </div>
  );
};
