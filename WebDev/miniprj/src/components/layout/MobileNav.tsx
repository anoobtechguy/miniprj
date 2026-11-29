import { clsx } from 'clsx';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Calculator,
  BookOpen,
  Sparkles,
  History,
  Settings,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Home' },
  { to: '/sgpa', icon: Calculator, label: 'SGPA' },
  { to: '/cgpa', icon: BookOpen, label: 'CGPA' },
  { to: '/whatif', icon: Sparkles, label: 'What-If' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function MobileNav() {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 safe-area-pb">
      <div className="flex items-stretch h-16">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex flex-col items-center justify-center flex-1 gap-0.5 text-xs font-medium transition-colors duration-150',
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400'
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={clsx(
                    'flex items-center justify-center w-10 h-6 rounded-full transition-colors',
                    isActive ? 'bg-indigo-50 dark:bg-indigo-950' : ''
                  )}
                >
                  <Icon size={18} />
                </span>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
