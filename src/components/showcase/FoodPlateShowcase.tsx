import React from 'react';
import { PlateMeta, PLATES_CATALOG } from '../../data/platesCatalog.ts';
import { OptimizedImage } from '../ui/OptimizedImage.tsx';
import { Sparkles, Utensils, Eye } from 'lucide-react';

interface FoodPlateShowcaseProps {
  activeDishIndex?: number;
  onDishChange?: (index: number) => void;
  onPlateClick?: (index: number, plate: PlateMeta) => void;
  className?: string;
  variant?: 'hero' | 'interactive';
  showControlsPill?: boolean;
}

/**
 * Componente 2D de exhibición visual de platos de alta cocina:
 * - Composición dinámica en arco escalonado con profundidad real y sombras multicapa.
 * - Plato activo destacado con halo luminoso rosa pastel (#FDBFF2) y elevación táctil.
 * - Totalmente responsive y ligero sin sobrecarga de GPU.
 */
export const FoodPlateShowcase: React.FC<FoodPlateShowcaseProps> = ({
  activeDishIndex = 0,
  onDishChange,
  onPlateClick,
  className = '',
  variant = 'hero',
}) => {
  const currentPlate = PLATES_CATALOG[activeDishIndex] || PLATES_CATALOG[0];

  const handleSelect = (idx: number, plate: PlateMeta) => {
    if (onDishChange) onDishChange(idx);
    if (onPlateClick) onPlateClick(idx, plate);
  };

  if (variant === 'interactive') {
    return (
      <div className={`relative w-full h-full flex flex-col items-center justify-center p-6 ${className}`}>
        {/* Glow de fondo temático */}
        <div
          className="absolute w-72 h-72 rounded-full blur-3xl opacity-35 pointer-events-none transition-all duration-700"
          style={{ backgroundColor: currentPlate.colorAccent }}
        />

        {/* Imagen central del plato en gran formato con agrandamiento suave al hover */}
        <div
          className="relative group cursor-pointer"
          onClick={() => handleSelect(activeDishIndex, currentPlate)}
        >
          <div className="w-56 h-56 sm:w-72 sm:h-72 lg:w-80 lg:h-80 rounded-full p-2.5 bg-white/20 backdrop-blur-md border-2 border-surface-blush/70 shadow-[0_24px_60px_rgba(69,3,28,0.45)] transition-transform duration-500 ease-out group-hover:scale-105">
            <div className="w-full h-full rounded-full overflow-hidden shadow-inner bg-ink/10">
              <OptimizedImage
                src={currentPlate.image}
                alt={currentPlate.name}
                width={400}
                height={400}
                priority
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
            </div>
          </div>

          {/* Badge flotante al pasar el cursor */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-surface/95 text-secondary text-[11px] font-bold tracking-wide shadow-lg border border-secondary-border flex items-center gap-1.5 opacity-95 group-hover:opacity-100 transition-opacity">
            <Eye className="w-3.5 h-3.5" />
            <span>Haz clic para explorar menú</span>
          </div>
        </div>

        {/* Metadatos culinarios */}
        <div className="relative z-10 mt-6 text-center max-w-sm">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ink/40 backdrop-blur-md text-white text-xs font-semibold border border-white/25">
            <Sparkles className="w-3 h-3 text-surface-blush" />
            {currentPlate.station} · {currentPlate.category}
          </span>
          <h3 className="mt-2.5 text-xl font-bold text-white tracking-tight drop-shadow-sm">
            {currentPlate.shortName}
          </h3>
          <p className="mt-1 text-xs text-white/85 line-clamp-2 leading-relaxed">
            {currentPlate.subtitle}
          </p>
        </div>
      </div>
    );
  }

  // Desplazamiento vertical en arco sutil para dinamismo sin invadir filas vecinas
  const arcOffsets = [
    'translate-y-2',
    '-translate-y-2',
    '-translate-y-4',
    '-translate-y-1',
    'translate-y-2',
  ];

  return (
    <div className={`relative w-full flex items-center justify-center ${className}`}>
      {/* Resplandor ambiental focalizado detrás de los platos */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[560px] h-48 rounded-full bg-surface-blush/18 blur-[80px]" />
      </div>

      {/* Riel dinámico en arco con espacio vertical reservado para etiquetas superior e inferior */}
      <div className="relative w-full max-w-[1060px] pt-10 pb-7 flex items-center justify-center gap-3 lg:gap-5 px-4">
        {PLATES_CATALOG.map((plate, idx) => {
          const isActive = idx === activeDishIndex;
          const zIndex = isActive ? 35 : 20 - Math.abs(idx - 2);
          const offsetClass = isActive ? '-translate-y-2.5' : arcOffsets[idx] || '';

          return (
            <button
              key={plate.id}
              type="button"
              onClick={() => handleSelect(idx, plate)}
              style={{ zIndex }}
              className={`relative cursor-pointer transition-all duration-300 ease-out group focus-visible:outline-none ${offsetClass} ${
                isActive ? 'scale-108' : 'hover:-translate-y-6 hover:scale-105'
              }`}
            >
              {/* Micro-etiqueta superior de estación en el plato activo */}
              {isActive && (
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-ink/80 backdrop-blur-md border border-surface-blush/50 text-surface-blush text-[10px] font-bold tracking-wide whitespace-nowrap shadow-md flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 text-primary-vibrant" />
                  <span>{plate.station}</span>
                </div>
              )}

              {/* Aro exterior con profundidad 3D y halo glassmorphic */}
              <div
                className={`relative rounded-full p-2 sm:p-2.5 transition-all duration-300 ease-out ${
                  isActive
                    ? 'bg-gradient-to-br from-surface-blush/70 via-white/35 to-primary-vibrant/50 backdrop-blur-md ring-3 ring-surface-blush shadow-[0_24px_48px_-8px_rgba(69,3,28,0.55)]'
                    : 'bg-white/18 backdrop-blur-md border border-white/40 shadow-[0_18px_36px_-10px_rgba(69,3,28,0.42)] opacity-92 group-hover:opacity-100 group-hover:border-surface-blush/80'
                }`}
              >
                {/* Plato cerámico con relieve interior */}
                <div
                  className={`rounded-full p-1.5 sm:p-2 bg-gradient-to-br from-surface via-canvas to-surface-soft shadow-[inset_0_2px_8px_rgba(69,3,28,0.12)] flex items-center justify-center transition-all duration-300 ${
                    isActive
                      ? 'w-28 h-28 sm:w-36 sm:h-36 lg:w-44 lg:h-44'
                      : 'w-24 h-24 sm:w-32 sm:h-32 lg:w-40 lg:h-40'
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden border border-line shadow-sm relative bg-ink/5">
                    <OptimizedImage
                      src={plate.image}
                      alt={plate.name}
                      width={200}
                      height={200}
                      priority={idx <= 2}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-112"
                    />

                    {/* Overlay interactivo al hover */}
                    <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/30 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2.5 py-1 rounded-full bg-surface/95 text-secondary text-[10px] font-bold shadow-md flex items-center gap-1">
                        <Utensils className="w-2.5 h-2.5" />
                        Ver
                      </span>
                    </div>
                  </div>
                </div>

                {/* Etiqueta flotante con el nombre de categoría */}
                <div
                  className={`absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold whitespace-nowrap shadow-[0_6px_16px_rgba(69,3,28,0.28)] border transition-all ${
                    isActive
                      ? 'bg-ink text-white border-surface-blush/60'
                      : 'bg-surface/95 text-ink border-white/80 group-hover:bg-surface group-hover:text-secondary'
                  }`}
                >
                  {plate.shortName}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// Aliases para retrocompatibilidad total sin romper imports existentes
export const FoodPlate2D = FoodPlateShowcase;
export const FoodPlate3D = FoodPlateShowcase;
