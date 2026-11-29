import { clsx } from 'clsx';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calculator,
  BookOpen,
  Sparkles,
  Target,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Plus,
  Users,
  AlertCircle,
} from 'lucide-react';
import { useAppStore, useActiveProfile } from '../../store/appStore';
import { Button } from '../ui/Button';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/sgpa', icon: Calculator, label: 'SGPA Calculator' },
  { to: '/cgpa', icon: BookOpen, label: 'CGPA Calculator' },
  { to: '/whatif', icon: Sparkles, label: 'What-If Calculator' },
  { to: '/target', icon: Target, label: 'Target CGPA' },
  { to: '/history', icon: History, label: 'Academic History' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useAppStore((s) => s.setSidebarCollapsed);
  const profiles = useAppStore((s) => s.profiles);
  const activeProfileId = useAppStore((s) => s.activeProfileId);
  const setActiveProfile = useAppStore((s) => s.setActiveProfile);
  const navigate = useNavigate();
  const activeProfile = useActiveProfile();

  return (
    <aside
      className={clsx(
        'hidden md:flex flex-col h-screen border-r border-slate-200 dark:border-slate-800',
        'bg-white dark:bg-slate-950 transition-all duration-300 ease-in-out flex-shrink-0',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className={clsx('flex items-center h-14 px-4 border-b border-slate-100 dark:border-slate-800', collapsed && 'justify-center')}>
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <GraduationCap className="h-4.5 w-4.5 text-white" size={18} />
          </div>
          {!collapsed && (
            <span className="font-bold text-slate-900 dark:text-white text-sm whitespace-nowrap">
              GradeCalc
            </span>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150',
                'group',
                isActive
                  ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-200',
                collapsed && 'justify-center px-2'
              )
            }
            title={collapsed ? label : undefined}
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={clsx('h-4.5 w-4.5 flex-shrink-0', isActive ? 'text-indigo-600 dark:text-indigo-400' : '')}
                  size={18}
                />
                {!collapsed && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Profile switcher */}
      {!collapsed && profiles.length > 0 && (
        <div className="px-3 pb-3 border-t border-slate-100 dark:border-slate-800 pt-3">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2 px-1">Profile</p>
          <select
            value={activeProfileId ?? ''}
            onChange={(e) => setActiveProfile(e.target.value)}
            className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-200 px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button
            onClick={() => navigate('/settings')}
            className="mt-2 w-full text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 px-1"
          >
            <Plus size={12} /> New Profile
          </button>
        </div>
      )}

      {/* Collapse toggle */}
      <div className="px-2 pb-4">
        <button
          onClick={() => setSidebarCollapsed(!collapsed)}
          className={clsx(
            'flex items-center justify-center w-full h-8 rounded-lg text-slate-400',
            'hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-600 dark:hover:text-slate-300 transition-colors',
            collapsed && 'w-10 mx-auto'
          )}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
  );
}
