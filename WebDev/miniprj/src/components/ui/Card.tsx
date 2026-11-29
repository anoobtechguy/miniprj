import { clsx } from 'clsx';
import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  description?: string;
  actions?: ReactNode;
  noPadding?: boolean;
}

export function Card({ children, className, title, description, actions, noPadding = false }: CardProps) {
  return (
    <div
      className={clsx(
        'rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm',
        className
      )}
    >
      {(title || actions) && (
        <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            {title && (
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
            )}
            {description && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2 ml-4">{actions}</div>}
        </div>
      )}
      <div className={clsx(!noPadding && 'p-5')}>{children}</div>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon?: ReactNode;
  iconBg?: string;
  trend?: { value: number; positive: boolean };
  className?: string;
}

export function StatCard({ label, value, sub, icon, iconBg, trend, className }: StatCardProps) {
  return (
    <div
      className={clsx(
        'rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-sm',
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide truncate">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
            {value}
          </p>
          {sub && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
          {trend && (
            <div
              className={clsx(
                'mt-2 flex items-center gap-1 text-xs font-medium',
                trend.positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'
              )}
            >
              <span>{trend.positive ? '▲' : '▼'}</span>
              <span>{Math.abs(trend.value).toFixed(2)}</span>
            </div>
          )}
        </div>
        {icon && (
          <div
            className={clsx(
              'flex items-center justify-center w-10 h-10 rounded-lg flex-shrink-0 ml-3',
              iconBg ?? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
            )}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
