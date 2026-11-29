import { useState, useRef } from 'react';
import {
  User,
  Plus,
  Trash2,
  Save,
  Moon,
  Sun,
  Monitor,
  Download,
  Upload,
  RefreshCw,
  AlertTriangle,
  Sliders,
  Palette,
  Database,
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useAppStore, useActiveProfile } from '../store/appStore';
import { exportCSV, exportPDF, exportJSON, importJSON } from '../utils/export';
import type { GradingScale, GradeMapping } from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';

export function Settings() {
  const {
    profiles,
    activeProfileId,
    gradingScales,
    theme,
    setTheme,
    addProfile,
    updateProfile,
    deleteProfile,
    setActiveProfile,
    addGradingScale,
    updateGradingScale,
    deleteGradingScale,
    resetProfile,
    resetAll,
    importState,
  } = useAppStore();
  const profile = useActiveProfile();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile form
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileUniversity, setNewProfileUniversity] = useState('');
  const [newProfileCourse, setNewProfileCourse] = useState('');
  const [newProfileScale, setNewProfileScale] = useState(gradingScales[0]?.id ?? '');

  // Confirm dialogs
  const [confirmResetProfile, setConfirmResetProfile] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [confirmDeleteProfile, setConfirmDeleteProfile] = useState<string | null>(null);

  // Custom scale editor
  const [editingScaleId, setEditingScaleId] = useState<string | null>(null);
  const [newScaleName, setNewScaleName] = useState('');
  const [newScaleMaxGPA, setNewScaleMaxGPA] = useState('10');
  const [newScaleFormula, setNewScaleFormula] = useState('cgpa * 10');
  const [newScaleFormulaLabel, setNewScaleFormulaLabel] = useState('CGPA × 10');
  const [newScaleGrades, setNewScaleGrades] = useState<GradeMapping[]>([
    { grade: 'A', gradePoint: 10, label: 'Outstanding' },
    { grade: 'F', gradePoint: 0, label: 'Fail' },
  ]);

  const handleCreateProfile = () => {
    if (!newProfileName.trim()) { toast.error('Enter a profile name.'); return; }
    addProfile(newProfileName.trim(), newProfileScale, newProfileUniversity || undefined, newProfileCourse || undefined);
    setNewProfileName('');
    setNewProfileUniversity('');
    setNewProfileCourse('');
    toast.success('Profile created!');
  };

  const handleExportCSV = () => {
    if (!profile) { toast.error('No active profile.'); return; }
    exportCSV(profile);
    toast.success('CSV exported!');
  };

  const handleExportPDF = () => {
    if (!profile) { toast.error('No active profile.'); return; }
    const scale = gradingScales.find((gs) => gs.id === profile.gradingScaleId);
    exportPDF(profile, scale?.percentageFormula ?? 'cgpa * 10');
    toast.success('PDF exported!');
  };

  const handleExportJSON = () => {
    exportJSON({ profiles, gradingScales: gradingScales.filter((gs) => !gs.isBuiltIn) });
    toast.success('Backup exported!');
  };

  const handleImportJSON = async (file: File) => {
    try {
      const data = await importJSON(file);
      importState(data);
      toast.success('Data imported successfully!');
    } catch (e) {
      toast.error('Invalid backup file.');
    }
  };

  const handleAddCustomScale = () => {
    if (!newScaleName.trim()) { toast.error('Enter a scale name.'); return; }
    if (newScaleGrades.length < 2) { toast.error('Add at least 2 grades.'); return; }
    addGradingScale({
      name: newScaleName,
      maxGPA: parseFloat(newScaleMaxGPA) || 10,
      grades: newScaleGrades,
      percentageFormula: newScaleFormula,
      percentageFormulaLabel: newScaleFormulaLabel,
    });
    setNewScaleName('');
    toast.success('Custom grading scale added!');
  };

  const themes: Array<{ value: typeof theme; label: string; icon: typeof Sun }> = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="p-4 md:p-6 space-y-6 pb-24 md:pb-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Settings</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Manage profiles, grading scales, and app preferences.
        </p>
      </div>

      {/* ── Profiles ─────────────────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <User size={16} className="text-indigo-500" />
          Profiles
        </div>

        {/* Existing profiles */}
        {profiles.length > 0 && (
          <Card noPadding>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {profiles.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      {p.name}
                      {p.id === activeProfileId && <Badge variant="indigo" size="sm">Active</Badge>}
                    </p>
                    {p.university && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.university}{p.course ? ` · ${p.course}` : ''}</p>
                    )}
                    <p className="text-xs text-slate-400 dark:text-slate-500">{p.semesters.length} semesters</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.id !== activeProfileId && (
                      <Button size="sm" variant="outline" onClick={() => setActiveProfile(p.id)}>
                        Switch
                      </Button>
                    )}
                    <button
                      onClick={() => setConfirmDeleteProfile(p.id)}
                      className="text-slate-400 hover:text-red-500 transition-colors p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Create new profile */}
        <Card title="Create New Profile">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="new-profile-name"
              label="Profile Name *"
              placeholder="e.g. B.Tech CSE"
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
            />
            <Select
              id="new-profile-scale"
              label="Default Grading Scale"
              value={newProfileScale}
              onChange={(e) => setNewProfileScale(e.target.value)}
              options={gradingScales.map((gs) => ({ value: gs.id, label: gs.name }))}
            />
            <Input
              id="new-profile-university"
              label="University (optional)"
              placeholder="e.g. VTU, Anna University"
              value={newProfileUniversity}
              onChange={(e) => setNewProfileUniversity(e.target.value)}
            />
            <Input
              id="new-profile-course"
              label="Course (optional)"
              placeholder="e.g. B.Tech CSE"
              value={newProfileCourse}
              onChange={(e) => setNewProfileCourse(e.target.value)}
            />
          </div>
          <div className="mt-4">
            <Button variant="primary" size="sm" onClick={handleCreateProfile}>
              <Plus size={15} /> Create Profile
            </Button>
          </div>
        </Card>

        {/* Profile precision setting */}
        {profile && (
          <Card title="Decimal Precision">
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-600 dark:text-slate-400">Display precision:</span>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    onClick={() => { updateProfile(profile.id, { decimalPrecision: n }); toast.success(`Set to ${n} decimal places`); }}
                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                      profile.decimalPrecision === n
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        )}
      </section>

      {/* ── Theme ─────────────────────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Palette size={16} className="text-indigo-500" />
          Appearance
        </div>
        <Card title="Theme">
          <div className="flex gap-3">
            {themes.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setTheme(value)}
                className={`flex flex-col items-center gap-2 px-4 py-3 rounded-xl border-2 transition-all text-sm font-medium flex-1 ${
                  theme === value
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </div>
        </Card>
      </section>

      {/* ── Grading Scales ─────────────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Sliders size={16} className="text-indigo-500" />
          Grading Scales
        </div>

        <Card title="Built-in Scales" noPadding>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {gradingScales.filter((gs) => gs.isBuiltIn).map((gs) => (
              <div key={gs.id} className="px-5 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{gs.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Max GPA: {gs.maxGPA} · {gs.grades.length} grades · %: {gs.percentageFormulaLabel}
                    </p>
                  </div>
                  <Badge variant="muted" size="sm">Built-in</Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {gs.grades.map((g) => (
                    <Badge key={g.grade} variant={g.gradePoint === 0 ? 'danger' : g.gradePoint >= gs.maxGPA * 0.9 ? 'success' : 'indigo'} size="sm">
                      {g.grade}: {g.gradePoint}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Custom scales */}
        {gradingScales.filter((gs) => !gs.isBuiltIn).length > 0 && (
          <Card title="Custom Scales" noPadding>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {gradingScales.filter((gs) => !gs.isBuiltIn).map((gs) => (
                <div key={gs.id} className="px-5 py-3 flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{gs.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Max GPA: {gs.maxGPA} · {gs.grades.length} grades
                    </p>
                  </div>
                  <button
                    onClick={() => { deleteGradingScale(gs.id); toast.success('Scale deleted.'); }}
                    className="text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Add custom scale */}
        <Card title="Add Custom Grading Scale">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="scale-name"
              label="Scale Name"
              placeholder="e.g. My University 10-pt"
              value={newScaleName}
              onChange={(e) => setNewScaleName(e.target.value)}
            />
            <Input
              id="scale-maxgpa"
              label="Max GPA"
              type="number"
              value={newScaleMaxGPA}
              onChange={(e) => setNewScaleMaxGPA(e.target.value)}
            />
            <Input
              id="scale-formula"
              label="Percentage Formula (use `cgpa`)"
              placeholder="e.g. cgpa * 10"
              value={newScaleFormula}
              onChange={(e) => setNewScaleFormula(e.target.value)}
              hint="Safe JS expression. Example: (cgpa - 0.5) * 10"
            />
            <Input
              id="scale-formula-label"
              label="Formula Display Label"
              placeholder="e.g. CGPA × 10"
              value={newScaleFormulaLabel}
              onChange={(e) => setNewScaleFormulaLabel(e.target.value)}
            />
          </div>
          <div className="mt-4 space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Grade Mappings</p>
            {newScaleGrades.map((gm, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Grade"
                  value={gm.grade}
                  onChange={(e) => setNewScaleGrades((prev) => prev.map((g, idx) => idx === i ? { ...g, grade: e.target.value } : g))}
                  className="w-20 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="number"
                  placeholder="Points"
                  value={gm.gradePoint}
                  onChange={(e) => setNewScaleGrades((prev) => prev.map((g, idx) => idx === i ? { ...g, gradePoint: parseFloat(e.target.value) || 0 } : g))}
                  className="w-20 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="text"
                  placeholder="Label (opt.)"
                  value={gm.label ?? ''}
                  onChange={(e) => setNewScaleGrades((prev) => prev.map((g, idx) => idx === i ? { ...g, label: e.target.value } : g))}
                  className="flex-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={() => setNewScaleGrades((prev) => prev.filter((_, idx) => idx !== i))}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            <div className="flex gap-2 mt-2">
              <Button size="sm" variant="ghost" onClick={() => setNewScaleGrades((prev) => [...prev, { grade: '', gradePoint: 0 }])}>
                <Plus size={13} /> Add Grade
              </Button>
              <Button size="sm" variant="primary" onClick={handleAddCustomScale}>
                <Save size={13} /> Save Scale
              </Button>
            </div>
          </div>
        </Card>
      </section>

      {/* ── Data Management ─────────────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Database size={16} className="text-indigo-500" />
          Data Management
        </div>

        <Card title="Export">
          <div className="flex flex-wrap gap-3">
            <Button size="sm" variant="outline" onClick={handleExportCSV}>
              <Download size={14} /> Export CSV
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportPDF}>
              <Download size={14} /> Export PDF
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportJSON}>
              <Download size={14} /> Backup JSON
            </Button>
          </div>
        </Card>

        <Card title="Import">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportJSON(file);
                e.target.value = '';
              }}
            />
            <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload size={14} /> Import JSON Backup
            </Button>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Import a previously exported JSON backup file. This will merge data with existing records.
            </p>
          </div>
        </Card>

        <Card title="Reset Data">
          <div className="flex flex-wrap gap-3">
            {profile && (
              <Button size="sm" variant="danger" onClick={() => setConfirmResetProfile(true)}>
                <RefreshCw size={14} /> Reset Current Profile
              </Button>
            )}
            <Button size="sm" variant="danger" onClick={() => setConfirmResetAll(true)}>
              <Trash2 size={14} /> Reset All Data
            </Button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            Resetting is permanent. Export a backup first.
          </p>
        </Card>
      </section>

      {/* Confirm dialogs */}
      <ConfirmDialog
        open={confirmResetProfile}
        onClose={() => setConfirmResetProfile(false)}
        onConfirm={() => { if (profile) { resetProfile(profile.id); setConfirmResetProfile(false); toast.success('Profile reset.'); } }}
        title="Reset Profile"
        message={`This will delete all semesters from "${profile?.name}". This cannot be undone.`}
        confirmLabel="Reset Profile"
      />
      <ConfirmDialog
        open={confirmResetAll}
        onClose={() => setConfirmResetAll(false)}
        onConfirm={() => { resetAll(); setConfirmResetAll(false); toast.success('All data reset.'); }}
        title="Reset All Data"
        message="This will delete ALL profiles, semesters, and custom grading scales permanently."
        confirmLabel="Reset Everything"
      />
      <ConfirmDialog
        open={!!confirmDeleteProfile}
        onClose={() => setConfirmDeleteProfile(null)}
        onConfirm={() => {
          if (confirmDeleteProfile) {
            deleteProfile(confirmDeleteProfile);
            setConfirmDeleteProfile(null);
            toast.success('Profile deleted.');
          }
        }}
        title="Delete Profile"
        message="This will permanently delete this profile and all its semesters."
        confirmLabel="Delete Profile"
      />
    </div>
  );
}
