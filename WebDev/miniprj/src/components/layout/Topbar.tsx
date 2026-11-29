import { Moon, Sun, Monitor, GraduationCap } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { clsx } from 'clsx';

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Dashboard',
  '/sgpa': 'SGPA Calculator',
  '/cgpa': 'CGPA Calculator',
  '/whatif': 'What-If Calculator',
  '/target': 'Target CGPA',
  '/history': 'Academic History',
  '/settings': 'Settings',
};

export function Topbar({ pathname }: { pathname: string }) {
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const label = ROUTE_LABELS[pathname] ?? 'GradeCalc';

  const cycleTheme = () => {
    const order: Array<typeof theme> = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <header className="h-14 flex items-center justify-between px-4 md:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex-shrink-0">
      {/* Mobile logo */}
      <div className="flex items-center gap-2 md:hidden">
        <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
          <GraduationCap size={16} className="text-white" />
        </div>
        <span className="font-bold text-slate-900 dark:text-white text-sm">GradeCalc</span>
      </div>

      {/* Page title on desktop */}
      <h1 className="hidden md:block text-sm font-semibold text-slate-900 dark:text-slate-100">
        {label}
      </h1>

      {/* Theme toggle */}
      <button
        onClick={cycleTheme}
        className={clsx(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium',
          'text-slate-500 dark:text-slate-400',
          'hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors duration-150'
        )}
        title={`Theme: ${theme}`}
      >
        <ThemeIcon size={15} />
        <span className="capitalize hidden sm:inline">{theme}</span>
      </button>
    </header>
  );
}
