import { clsx } from 'clsx';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'danger' | 'warning' | 'indigo' | 'muted';
  size?: 'sm' | 'md';
  className?: string;
}

const variants = {
  default: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400',
  danger: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400',
  warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
  indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400',
  muted: 'bg-slate-50 text-slate-500 dark:bg-slate-900 dark:text-slate-500',
};

const sizes = {
  sm: 'px-1.5 py-0.5 text-xs',
  md: 'px-2 py-1 text-xs',
};

export function Badge({ children, variant = 'default', size = 'md', className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-md',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </span>
  );
}

// Grade badge — color-coded by grade point vs max
export function GradeBadge({ grade, gradePoint, maxGPA }: { grade: string; gradePoint: number; maxGPA: number }) {
  const ratio = gradePoint / maxGPA;
  const variant =
    gradePoint === 0
      ? 'danger'
      : ratio >= 0.9
      ? 'success'
      : ratio >= 0.6
      ? 'indigo'
      : ratio >= 0.4
      ? 'warning'
      : 'danger';

  return (
    <Badge variant={variant}>
      {grade} ({gradePoint})
    </Badge>
  );
}
