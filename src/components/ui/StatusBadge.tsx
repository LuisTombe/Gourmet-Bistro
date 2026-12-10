import React from 'react';
import { Clock, ChefHat, CheckCircle2, CheckCheck, CircleDot } from 'lucide-react';

export type BadgeStatus =
  | 'Pendiente'
  | 'En preparación'
  | 'Listo'
  | 'Entregado'
  | 'Disponible'
  | 'Ocupada'
  | string;

const statusStyles: Record<
  string,
  { bg: string; text: string; border: string; icon: React.ReactNode }
> = {
  Pendiente: {
    bg: 'bg-primary-soft',
    text: 'text-primary',
    border: 'border-primary-border',
    icon: <Clock className="w-3.5 h-3.5 text-primary" />,
  },
  'En preparación': {
    bg: 'bg-accent-soft',
    text: 'text-accent',
    border: 'border-accent-border',
    icon: <ChefHat className="w-3.5 h-3.5 text-accent animate-pulse" />,
  },
  Listo: {
    bg: 'bg-success-soft',
    text: 'text-success',
    border: 'border-success-border',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-success" />,
  },
  Entregado: {
    bg: 'bg-surface-muted',
    text: 'text-ink-muted',
    border: 'border-line',
    icon: <CheckCheck className="w-3.5 h-3.5 text-ink-subtle" />,
  },
  Disponible: {
    bg: 'bg-success-soft',
    text: 'text-success',
    border: 'border-success-border',
    icon: <CircleDot className="w-3 h-3 text-success fill-success" />,
  },
  Ocupada: {
    bg: 'bg-secondary-soft',
    text: 'text-secondary',
    border: 'border-secondary-border',
    icon: <CircleDot className="w-3 h-3 text-secondary fill-secondary animate-pulse" />,
  },
};

interface StatusBadgeProps {
  status: BadgeStatus;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  showIcon = true,
}) => {
  const config = statusStyles[status] || {
    bg: 'bg-surface-soft',
    text: 'text-ink',
    border: 'border-line',
    icon: null,
  };

  const sizeClasses = {
    sm: 'text-[11px] px-2.5 py-0.5 gap-1',
    md: 'text-xs px-3 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  }[size];

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border tracking-wide transition-colors ${config.bg} ${config.text} ${config.border} ${sizeClasses}`}
    >
      {showIcon && config.icon}
      <span>{status}</span>
    </span>
  );
};
