import { Link } from 'react-router-dom';
import {
  BookOpen,
  Calculator,
  GraduationCap,
  Award,
  TrendingUp,
  Layers,
  AlertCircle,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { useActiveProfile, useActiveScale, useAppStore } from '../store/appStore';
import { computeDashboardStats, computeCGPA, formatGPA, formatPercentage } from '../utils/calculations';
import { StatCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export function Dashboard() {
  const profile = useActiveProfile();
  const scale = useActiveScale();
  const stats = computeDashboardStats(profile, scale);

  const chartData = profile?.semesters.map((sem, i) => ({
    name: sem.name.replace('Semester', 'Sem'),
    sgpa: parseFloat((sem.isManualEntry ? sem.manualSGPA ?? 0 : sem.sgpa).toFixed(2)),
  })) ?? [];

  const cgpa = profile ? computeCGPA(profile.semesters).cgpa : 0;

  const hasData = (profile?.semesters.length ?? 0) > 0;

  return (
    <div className="p-4 md:p-6 space-y-6 pb-24 md:pb-6">
      {/* Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {profile ? `Welcome back! 👋` : 'Welcome to GradeCalc'}
          </h2>
          {profile && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {profile.name}
              {profile.university && ` · ${profile.university}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link to="/sgpa">
            <Button size="sm" variant="primary">
              <Calculator size={15} /> Calculate SGPA
            </Button>
          </Link>
        </div>
      </div>

      {!profile ? (
        <EmptyState />
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              label="Current CGPA"
              value={formatGPA(stats.currentCGPA, profile.decimalPrecision)}
              sub={scale ? `out of ${scale.maxGPA}` : undefined}
              icon={<Award size={18} />}
              iconBg="bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400"
            />
            <StatCard
              label="Latest SGPA"
              value={formatGPA(stats.latestSGPA, profile.decimalPrecision)}
              sub="most recent semester"
              icon={<GraduationCap size={18} />}
              iconBg="bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400"
            />
            <StatCard
              label="Total Credits"
              value={stats.totalCredits}
              sub="accumulated"
              icon={<Layers size={18} />}
              iconBg="bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400"
            />
            <StatCard
              label="Semesters"
              value={stats.completedSemesters}
              sub={stats.pendingBacklogs > 0 ? `${stats.pendingBacklogs} backlog(s)` : 'completed'}
              icon={<BookOpen size={18} />}
              iconBg={
                stats.pendingBacklogs > 0
                  ? 'bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400'
                  : 'bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400'
              }
            />
          </div>

          {/* Percentage card */}
          {scale && hasData && (
            <div className="rounded-xl border border-indigo-100 dark:border-indigo-900 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">
                    Percentage Equivalent
                  </p>
                  <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                    {formatPercentage(stats.percentage, 2)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Formula: {scale.percentageFormulaLabel}
                  </p>
                </div>
                <TrendingUp className="h-10 w-10 text-indigo-300 dark:text-indigo-700" />
              </div>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-3 flex items-start gap-1.5">
                <AlertCircle size={12} className="mt-0.5 flex-shrink-0" />
                Percentage formula varies by university. Verify with your official regulations.
              </p>
            </div>
          )}

          {/* Chart */}
          {chartData.length >= 2 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Semester Performance
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">SGPA trend across semesters</p>
                </div>
                <Badge variant="indigo">
                  CGPA: {formatGPA(cgpa, profile.decimalPrecision)}
                </Badge>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-100 dark:text-slate-800" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: 'currentColor' }}
                    className="text-slate-500 dark:text-slate-400"
                  />
                  <YAxis
                    domain={[0, scale?.maxGPA ?? 10]}
                    tick={{ fontSize: 11, fill: 'currentColor' }}
                    className="text-slate-500 dark:text-slate-400"
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--tooltip-bg, white)',
                      border: '1px solid #e2e8f0',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(val: number) => [val.toFixed(2), 'SGPA']}
                  />
                  <ReferenceLine
                    y={cgpa}
                    stroke="#6366f1"
                    strokeDasharray="4 4"
                    label={{ value: `CGPA ${formatGPA(cgpa, 2)}`, position: 'right', fontSize: 11, fill: '#6366f1' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="sgpa"
                    stroke="#6366f1"
                    strokeWidth={2}
                    dot={{ fill: '#6366f1', r: 4, strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: '#4f46e5' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Semester list */}
          {hasData && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Semester Overview
                </h3>
                <Link to="/history">
                  <Button variant="ghost" size="sm">View all</Button>
                </Link>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {[...profile.semesters].reverse().slice(0, 5).map((sem) => {
                  const semSGPA = sem.isManualEntry ? sem.manualSGPA ?? 0 : sem.sgpa;
                  const credits = sem.isManualEntry ? sem.manualCredits ?? 0 : sem.totalCredits;
                  return (
                    <div
                      key={sem.id}
                      className="flex items-center justify-between px-5 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{sem.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{credits} credits</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge
                          variant={semSGPA >= 8 ? 'success' : semSGPA >= 6 ? 'indigo' : semSGPA >= 5 ? 'warning' : 'danger'}
                        >
                          SGPA {formatGPA(semSGPA, profile.decimalPrecision)}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Backlogs */}
          {stats.pendingBacklogs > 0 && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex items-center gap-3">
              <AlertCircle className="text-amber-600 dark:text-amber-400 flex-shrink-0" size={18} />
              <div>
                <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                  {stats.pendingBacklogs} pending backlog{stats.pendingBacklogs > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                  Track and clear backlogs in <Link to="/history" className="underline">Academic History</Link>.
                </p>
              </div>
            </div>
          )}

          {/* Quick actions */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">Quick Actions</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { to: '/sgpa', icon: Calculator, label: 'New SGPA', color: 'indigo' },
                { to: '/cgpa', icon: BookOpen, label: 'View CGPA', color: 'emerald' },
                { to: '/whatif', icon: Sparkles, label: 'What-If', color: 'purple' },
                { to: '/target', icon: TrendingUp, label: 'Target CGPA', color: 'blue' },
              ].map(({ to, icon: Icon, label, color }) => (
                <Link
                  key={to}
                  to={to}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border border-${color}-100 dark:border-${color}-900 bg-${color}-50 dark:bg-${color}-950/30 hover:bg-${color}-100 dark:hover:bg-${color}-950/50 transition-colors`}
                >
                  <Icon size={20} className={`text-${color}-600 dark:text-${color}-400`} />
                  <span className={`text-xs font-medium text-${color}-700 dark:text-${color}-400`}>{label}</span>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center mb-4">
        <GraduationCap className="text-indigo-600 dark:text-indigo-400" size={28} />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2">
        No profile yet
      </h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mb-6">
        Create your first academic profile to start tracking your SGPA and CGPA.
      </p>
      <div className="flex gap-3">
        <Link to="/settings">
          <Button variant="primary" size="md">
            <Plus size={16} /> Create Profile
          </Button>
        </Link>
        <Link to="/sgpa">
          <Button variant="outline" size="md">
            <Calculator size={16} /> Quick Calculate
          </Button>
        </Link>
      </div>
    </div>
  );
}
