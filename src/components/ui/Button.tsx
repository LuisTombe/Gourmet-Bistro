import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-primary hover:bg-primary-hover active:bg-primary-active text-white border border-transparent shadow-xs',
  secondary:
    'bg-surface-soft hover:bg-surface-blush/50 active:bg-surface-blush/70 text-ink border border-line-strong',
  accent:
    'bg-accent hover:bg-accent-hover active:bg-accent-active text-white border border-transparent shadow-xs',
  ghost:
    'bg-transparent hover:bg-surface-soft active:bg-surface-blush/40 text-secondary border border-transparent',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-4.5 py-2.5 text-[13px]',
  lg: 'px-6 py-3.5 text-[15px]',
};

export const Button: React.FC<ButtonProps> = React.memo(
  ({
    variant = 'primary',
    size = 'md',
    disabled = false,
    className = '',
    children,
    ...rest
  }) => {
    return (
      <button
        type="button"
        disabled={disabled}
        className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  }
);

export default Button;
