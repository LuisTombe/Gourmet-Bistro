import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  action?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  badge,
  actions,
  action,
}) => {
  const renderedAction = action || actions;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-surface via-surface to-surface-soft/55 border border-line px-6 py-5 shadow-[var(--shadow-card)] flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Trazo vertical de acento lateral izquierdo */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-ink via-secondary to-primary-vibrant"
      />

      <div className="pl-2">
        <div className="flex items-center gap-3 flex-wrap">
          <h1
            style={{ fontFamily: "'Nunito', 'Plus Jakarta Sans', sans-serif" }}
            className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight leading-tight"
          >
            {title}
          </h1>
          {badge &&
            (typeof badge === 'string' ? (
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-surface-soft text-secondary border border-secondary-border shadow-2xs">
                {badge}
              </span>
            ) : (
              badge
            ))}
        </div>
        {subtitle && (
          <p className="mt-1.5 text-sm text-ink-muted font-normal leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>

      {renderedAction && (
        <div className="flex items-center gap-2.5 flex-wrap pl-2 md:pl-0 shrink-0">
          {renderedAction}
        </div>
      )}
    </div>
  );
};
