import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Plus, Trash2, Edit2, Save, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { useActiveProfile, useActiveScale, useAppStore } from '../store/appStore';
import { computeSGPA, formatGPA } from '../utils/calculations';
import type { Subject, Semester } from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { Badge, GradeBadge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';

function emptySubject(gradingScaleId?: string): Subject {
  return {
    id: uuidv4(),
    name: '',
    code: '',
    credits: 3,
    grade: '',
    gradePoint: 0,
  };
}

export function SGPACalculator() {
  const profile = useActiveProfile();
  const scale = useActiveScale();
  const { addSemester, updateSemester } = useAppStore();
  const toast = useToast();

  // If a semester is selected for editing
  const [activeSemId, setActiveSemId] = useState<string | null>(null);
  const [semName, setSemName] = useState('');
  const [subjects, setSubjects] = useState<Subject[]>([emptySubject()]);
  const [savingNew, setSavingNew] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [gradingScaleId, setGradingScaleId] = useState(profile?.gradingScaleId ?? 'ten-point-india');
  const gradingScales = useAppStore((s) => s.gradingScales);

  const activeScale = gradingScales.find((gs) => gs.id === gradingScaleId) ?? scale;

  const updateSubject = useCallback((id: string, field: keyof Subject, value: string | number | boolean) => {
    setSubjects((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const updated = { ...s, [field]: value };
        // Auto-fill grade point from grade
        if (field === 'grade' && activeScale) {
          const mapping = activeScale.grades.find((g) => g.grade === value);
          if (mapping) updated.gradePoint = mapping.gradePoint;
        }
        return updated;
      })
    );
  }, [activeScale]);

  const addRow = () => setSubjects((prev) => [...prev, emptySubject()]);

  const removeRow = (id: string) => {
    if (subjects.length === 1) return;
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  const validSubjects = subjects.filter((s) => s.name.trim() && s.credits > 0 && s.grade);
  const result = computeSGPA(validSubjects);
  const precision = profile?.decimalPrecision ?? 2;

  const handleSave = () => {
    if (!profile) {
      toast.error('Create a profile first in Settings.');
      return;
    }
    if (!semName.trim()) {
      toast.error('Enter a semester name before saving.');
      return;
    }
    if (validSubjects.length === 0) {
      toast.error('Add at least one valid subject.');
      return;
    }

    const semester: Omit<Semester, 'id' | 'editHistory'> = {
      name: semName.trim(),
      subjects: validSubjects,
      sgpa: result.sgpa,
      totalCredits: result.totalCredits,
      earnedCredits: validSubjects.filter((s) => s.gradePoint > 0).reduce((sum, s) => sum + s.credits, 0),
      isManualEntry: false,
      gradingScaleId,
      completedOn: new Date().toISOString(),
    };

    if (activeSemId) {
      updateSemester(profile.id, activeSemId, semester, 'Updated semester details');
      toast.success('Semester updated!');
    } else {
      addSemester(profile.id, semester);
      toast.success('Semester saved!');
    }

    setSubjects([emptySubject()]);
    setSemName('');
    setActiveSemId(null);
  };

  const gradeOptions = activeScale?.grades.map((g) => ({
    value: g.grade,
    label: `${g.grade} (${g.gradePoint})${g.label ? ' — ' + g.label : ''}`,
  })) ?? [];

  return (
    <div className="p-4 md:p-6 space-y-5 pb-24 md:pb-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">SGPA Calculator</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Add subjects for a semester and calculate your SGPA instantly.
        </p>
      </div>

      {/* Grading scale + semester name */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="sem-name"
            label="Semester Name"
            placeholder="e.g. Semester 3, Fall 2024"
            value={semName}
            onChange={(e) => setSemName(e.target.value)}
          />
          <Select
            id="grading-scale"
            label="Grading Scale"
            value={gradingScaleId}
            onChange={(e) => setGradingScaleId(e.target.value)}
            options={gradingScales.map((gs) => ({ value: gs.id, label: gs.name }))}
          />
        </div>
        {activeScale && (
          <div className="mt-3 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
            <Info size={13} className="mt-0.5 flex-shrink-0" />
            <span>
              Using <strong>{activeScale.name}</strong>. Max GPA: {activeScale.maxGPA}.
              {activeScale.description && ` ${activeScale.description}`}
            </span>
          </div>
        )}
      </Card>

      {/* Subject table */}
      <Card title="Subjects" actions={<Button size="sm" variant="outline" onClick={addRow}><Plus size={14} /> Add Subject</Button>}>
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-sm border-collapse min-w-[520px]">
            <thead>
              <tr className="text-left border-b border-slate-100 dark:border-slate-800">
                <th className="pb-2 font-medium text-slate-500 dark:text-slate-400 pr-3">Subject Name</th>
                <th className="pb-2 font-medium text-slate-500 dark:text-slate-400 pr-3 w-24">Code</th>
                <th className="pb-2 font-medium text-slate-500 dark:text-slate-400 pr-3 w-20">Credits</th>
                <th className="pb-2 font-medium text-slate-500 dark:text-slate-400 pr-3 w-36">Grade</th>
                <th className="pb-2 font-medium text-slate-500 dark:text-slate-400 w-20">GP</th>
                <th className="pb-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
              {subjects.map((sub) => (
                <tr key={sub.id} className="group">
                  <td className="py-1.5 pr-3">
                    <input
                      type="text"
                      placeholder="Subject name"
                      value={sub.name}
                      onChange={(e) => updateSubject(sub.id, 'name', e.target.value)}
                      className="w-full bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-slate-900 dark:text-slate-100 py-1 placeholder:text-slate-400"
                    />
                  </td>
                  <td className="py-1.5 pr-3">
                    <input
                      type="text"
                      placeholder="Code"
                      value={sub.code ?? ''}
                      onChange={(e) => updateSubject(sub.id, 'code', e.target.value)}
                      className="w-full bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-slate-900 dark:text-slate-100 py-1 placeholder:text-slate-400"
                    />
                  </td>
                  <td className="py-1.5 pr-3">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      value={sub.credits}
                      onChange={(e) => updateSubject(sub.id, 'credits', parseFloat(e.target.value) || 0)}
                      className="w-16 bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-slate-900 dark:text-slate-100 py-1 text-center"
                    />
                  </td>
                  <td className="py-1.5 pr-3">
                    <select
                      value={sub.grade}
                      onChange={(e) => updateSubject(sub.id, 'grade', e.target.value)}
                      className="w-full bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-slate-900 dark:text-slate-100 py-1 cursor-pointer"
                    >
                      <option value="">Select grade</option>
                      {gradeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1.5 text-center">
                    {sub.grade && activeScale ? (
                      <GradeBadge grade={sub.grade} gradePoint={sub.gradePoint} maxGPA={activeScale.maxGPA} />
                    ) : (
                      <span className="text-slate-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="py-1.5 text-center">
                    <button
                      onClick={() => removeRow(sub.id)}
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-all"
                      disabled={subjects.length === 1}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button size="sm" variant="ghost" onClick={addRow}>
            <Plus size={14} /> Add another subject
          </Button>
        </div>
      </Card>

      {/* Result */}
      {validSubjects.length > 0 && (
        <div className="rounded-xl border border-indigo-100 dark:border-indigo-900 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">
                SGPA Result
              </p>
              <p className="text-4xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {formatGPA(result.sgpa, precision)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {result.totalWeightedPoints.toFixed(2)} ÷ {result.totalCredits} credits
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Credits</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{result.totalCredits}</p>
            </div>
          </div>

          {/* Breakdown toggle */}
          <button
            onClick={() => setShowBreakdown(!showBreakdown)}
            className="mt-4 flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            {showBreakdown ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {showBreakdown ? 'Hide' : 'Show'} calculation breakdown
          </button>

          {showBreakdown && (
            <div className="mt-3 rounded-lg bg-white/60 dark:bg-slate-900/60 border border-indigo-100 dark:border-indigo-900 overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-indigo-50 dark:bg-indigo-950/60">
                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">Subject</th>
                    <th className="text-center px-3 py-2 font-medium text-slate-600 dark:text-slate-400">Credits</th>
                    <th className="text-center px-3 py-2 font-medium text-slate-600 dark:text-slate-400">GP</th>
                    <th className="text-center px-3 py-2 font-medium text-slate-600 dark:text-slate-400">Credits × GP</th>
                  </tr>
                </thead>
                <tbody>
                  {result.subjectBreakdown.map((bd, i) => (
                    <tr key={i} className="border-t border-indigo-50 dark:border-indigo-900/50">
                      <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{bd.subject.name}</td>
                      <td className="px-3 py-2 text-center text-slate-600 dark:text-slate-400">{bd.subject.credits}</td>
                      <td className="px-3 py-2 text-center text-slate-600 dark:text-slate-400">{bd.subject.gradePoint}</td>
                      <td className="px-3 py-2 text-center font-medium text-slate-700 dark:text-slate-300">{bd.weightedPoints.toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 font-semibold">
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-200">Total</td>
                    <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-200">{result.totalCredits}</td>
                    <td className="px-3 py-2 text-center"></td>
                    <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-200">{result.totalWeightedPoints.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
              <div className="px-3 py-2 bg-indigo-100/60 dark:bg-indigo-900/40 text-xs text-indigo-700 dark:text-indigo-300 font-mono">
                SGPA = {result.totalWeightedPoints.toFixed(2)} ÷ {result.totalCredits} = <strong>{formatGPA(result.sgpa, precision)}</strong>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Save */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <Button variant="primary" size="md" onClick={handleSave} fullWidth>
          <Save size={15} /> Save Semester
        </Button>
        <Button
          variant="outline"
          size="md"
          onClick={() => {
            setSubjects([emptySubject()]);
            setSemName('');
            setActiveSemId(null);
          }}
        >
          Clear
        </Button>
      </div>

      {/* Disclaimer */}
      <p className="text-xs text-slate-400 dark:text-slate-500">
        SGPA = Σ(Credits × Grade Points) ÷ Σ(Credits). Calculations are rounded only for display.
      </p>
    </div>
  );
}
