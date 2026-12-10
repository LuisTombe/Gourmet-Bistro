import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  badgeVariant?: 'success' | 'danger' | 'neutral';
  disabled?: boolean;
}

interface ResponsiveSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  id?: string;
  ariaLabel?: string;
  hasError?: boolean;
  className?: string;
  triggerClassName?: string;
  disabled?: boolean;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

export const ResponsiveSelect: React.FC<ResponsiveSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Seleccione una opción...',
  id,
  ariaLabel,
  hasError = false,
  className = '',
  triggerClassName = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value) ?? null;

  const computePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;
    const gap = 6;

    const spaceBelow = viewportH - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;

    // Flip upward if below space is tight (< 210px) and there is more space above
    const openUpward = spaceBelow < 210 && spaceAbove > spaceBelow;
    const availableHeight = openUpward ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(140, Math.min(300, availableHeight));

    // Clamp width and left within safe horizontal viewport bounds
    const maxSafeWidth = viewportW - margin * 2;
    const width = Math.min(Math.max(rect.width, 200), maxSafeWidth);
    let left = rect.left;
    if (left + width > viewportW - margin) {
      left = Math.max(margin, viewportW - margin - width);
    }
    if (left < margin) {
      left = margin;
    }

    const top = openUpward
      ? Math.max(margin, rect.top - gap)
      : Math.min(viewportH - margin, rect.bottom + gap);

    setMenuPos({ top, left, width, maxHeight, openUpward });
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    computePosition();

    const handleScrollOrResize = () => computePosition();
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });

    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [isOpen, computePosition]);

  useEffect(() => {
    if (isOpen) {
      const idx = options.findIndex((opt) => opt.value === value);
      setHighlightedIndex(idx >= 0 ? idx : 0);
    }
  }, [isOpen, options, value]);

  const handleSelect = (opt: SelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else if (highlightedIndex >= 0 && options[highlightedIndex]) {
        handleSelect(options[highlightedIndex]);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
      }
    }
  };

  const getBadgeClasses = (variant?: SelectOption['badgeVariant']) => {
    if (variant === 'success') {
      return 'bg-success-soft text-success border-success-border';
    }
    if (variant === 'danger') {
      return 'bg-danger-soft text-danger border-danger-border';
    }
    return 'bg-surface-muted text-ink-muted border-line';
  };

  return (
    <div className={`relative w-full ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`w-full min-h-[44px] py-2.5 pl-3.5 pr-10 rounded-xl text-sm font-medium border text-left flex items-center justify-between gap-2 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 disabled:cursor-not-allowed ${
          hasError
            ? 'bg-danger-soft border-danger text-danger'
            : isOpen
              ? 'bg-surface border-accent ring-2 ring-accent/20 text-ink'
              : 'bg-surface border-line-strong hover:border-secondary text-ink'
        } ${triggerClassName}`}
      >
        <span className="flex-1 min-w-0 truncate">
          {selectedOption ? (
            <span className="flex items-center gap-2 min-w-0">
              <span className="truncate">{selectedOption.label}</span>
              {selectedOption.badge && (
                <span
                  className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getBadgeClasses(
                    selectedOption.badgeVariant
                  )}`}
                >
                  {selectedOption.badge}
                </span>
              )}
            </span>
          ) : (
            <span className="text-ink-subtle">{placeholder}</span>
          )}
        </span>

        <ChevronDown
          className={`w-4 h-4 shrink-0 text-ink-subtle absolute right-3 top-1/2 -translate-y-1/2 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-accent' : ''
          }`}
        />
      </button>

      {isOpen &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              left: `${menuPos.left}px`,
              top: `${menuPos.top}px`,
              width: `${menuPos.width}px`,
              maxHeight: `${menuPos.maxHeight}px`,
              transform: menuPos.openUpward ? 'translateY(-100%)' : 'none',
              zIndex: 9999,
            }}
            className="bg-surface border border-line rounded-xl shadow-2xl overflow-y-auto overscroll-contain py-1.5"
          >
            {options.length === 0 ? (
              <div className="px-3.5 py-3 text-xs text-ink-subtle text-center">
                No hay opciones disponibles
              </div>
            ) : (
              options.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <button
                    key={`${opt.value}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`w-full min-h-[42px] px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-surface-soft text-secondary font-semibold'
                        : isHighlighted
                          ? 'bg-canvas text-ink'
                          : 'text-ink hover:bg-canvas'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="break-words leading-snug">{opt.label}</span>
                        {opt.badge && (
                          <span
                            className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getBadgeClasses(
                              opt.badgeVariant
                            )}`}
                          >
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.sublabel && (
                        <div className="text-[11px] text-ink-subtle mt-0.5 leading-snug">
                          {opt.sublabel}
                        </div>
                      )}
                    </div>

                    {isSelected && <Check className="w-4 h-4 text-accent shrink-0" />}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
