import React from 'react';
import { OrderStatus, TableStatus } from '../types/index.ts';

interface StatusBadgeProps {
  status: OrderStatus | TableStatus;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  className = '',
}) => {
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1.5',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-semibold',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-bold',
  };

  const getStyle = () => {
    switch (status) {
      case 'Pendiente':
        return {
          bg: 'bg-primary-soft text-primary border border-primary-border',
          dot: 'bg-primary-vibrant',
        };
      case 'En preparación':
        return {
          bg: 'bg-accent-soft text-accent border border-accent-border',
          dot: 'bg-accent animate-pulse',
        };
      case 'Listo':
        return {
          bg: 'bg-success-soft text-success border border-success-border',
          dot: 'bg-success',
        };
      case 'Entregado':
        return {
          bg: 'bg-surface-muted text-ink-muted border border-line',
          dot: 'bg-ink-subtle',
        };
      case 'Disponible':
        return {
          bg: 'bg-success-soft text-success border border-success-border',
          dot: 'bg-success',
        };
      case 'Ocupada':
        return {
          bg: 'bg-secondary-soft text-secondary border border-secondary-border',
          dot: 'bg-secondary',
        };
      default:
        return {
          bg: 'bg-surface-soft text-ink border border-line',
          dot: 'bg-ink-subtle',
        };
    }
  };

  const config = getStyle();

  return (
    <span
      className={`inline-flex items-center rounded-full transition-colors ${config.bg} ${sizeClasses[size]} ${className}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${config.dot}`} />
      <span className="tracking-wide">{status}</span>
    </span>
  );
};
