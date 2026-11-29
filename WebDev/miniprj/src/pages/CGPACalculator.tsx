import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Plus, Trash2, ChevronDown, ChevronUp, Info, AlertCircle } from 'lucide-react';
import { useActiveProfile, useActiveScale, useAppStore } from '../store/appStore';
import { computeCGPA, computePercentage, formatGPA, formatPercentage } from '../utils/calculations';
import type { Semester } from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';

interface ManualSemRow {
  id: string;
  name: string;
  sgpa: string;
  credits: string;
}

export function CGPACalculator() {
  const profile = useActiveProfile();
  const scale = useActiveScale();
  const gradingScales = useAppStore((s) => s.gradingScales);
  const toast = useToast();

  const [mode, setMode] = useState<'saved' | 'manual'>('saved');
  const [manualRows, setManualRows] = useState<ManualSemRow[]>([
    { id: uuidv4(), name: 'Semester 1', sgpa: '', credits: '' },
  ]);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const precision = profile?.decimalPrecision ?? 2;

  // Determine which semesters to use
  const savedSemesters = profile?.semesters ?? [];

  // Build "effective" semester list for manual mode
  const manualSemesters: Semester[] = manualRows
    .filter((r) => parseFloat(r.sgpa) > 0 && parseFloat(r.credits) > 0)
    .map((r) => ({
      id: r.id,
      name: r.name || `Semester`,
      subjects: [],
      sgpa: 0,
      totalCredits: parseFloat(r.credits),
      earnedCredits: 0,
      isManualEntry: true,
      manualSGPA: parseFloat(r.sgpa),
      manualCredits: parseFloat(r.credits),
      gradingScaleId: profile?.gradingScaleId ?? 'ten-point-india',
      editHistory: [],
    }));

  const activeSemesters = mode === 'saved' ? savedSemesters : manualSemesters;
  const result = computeCGPA(activeSemesters);
  const activeScale = scale ?? gradingScales[0];
  const percentage = activeScale
    ? computePercentage(result.cgpa, activeScale.percentageFormula)
    : 0;

  const addManualRow = () => {
    setManualRows((prev) => [
      ...prev,
      { id: uuidv4(), name: `Semester ${prev.length + 1}`, sgpa: '', credits: '' },
    ]);
  };

  const updateManualRow = (id: string, field: keyof ManualSemRow, value: string) => {
    setManualRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const removeManualRow = (id: string) => {
    if (manualRows.length === 1) return;
    setManualRows((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="p-4 md:p-6 space-y-5 pb-24 md:pb-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">CGPA Calculator</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Calculate your cumulative GPA using weighted semester credits.
        </p>
      </div>

      {/* Mode toggle */}
      <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
        {(['saved', 'manual'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              mode === m
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {m === 'saved' ? 'From Saved Semesters' : 'Manual Entry'}
          </button>
        ))}
      </div>

      {mode === 'saved' ? (
        savedSemesters.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No semesters saved yet. Use the SGPA Calculator to add semesters.
          </div>
        ) : (
          <Card title="Semester Data">
            <div className="space-y-2">
              {savedSemesters.map((sem) => {
                const semSGPA = sem.isManualEntry ? sem.manualSGPA ?? 0 : sem.sgpa;
                const credits = sem.isManualEntry ? sem.manualCredits ?? 0 : sem.totalCredits;
                const semScale = gradingScales.find((gs) => gs.id === sem.gradingScaleId);
                return (
                  <div
                    key={sem.id}
                    className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-slate-50 dark:bg-slate-800"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{sem.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {credits} credits · {sem.subjects.length} subjects
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge variant={semSGPA >= 8 ? 'success' : semSGPA >= 6 ? 'indigo' : semSGPA >= 5 ? 'warning' : 'danger'}>
                        SGPA {formatGPA(semSGPA, precision)}
                      </Badge>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                        {(credits * semSGPA).toFixed(2)} weighted pts
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )
      ) : (
        <Card
          title="Manual Semester Entry"
          actions={<Button size="sm" variant="outline" onClick={addManualRow}><Plus size={14} /> Add Row</Button>}
        >
          <div className="space-y-2">
            {manualRows.map((row, i) => (
              <div key={row.id} className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    placeholder={`Semester ${i + 1}`}
                    value={row.name}
                    onChange={(e) => updateManualRow(row.id, 'name', e.target.value)}
                    className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-slate-900 dark:text-slate-100 py-1 placeholder:text-slate-400"
                  />
                </div>
                <div className="w-24">
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.01}
                    placeholder="SGPA"
                    value={row.sgpa}
                    onChange={(e) => updateManualRow(row.id, 'sgpa', e.target.value)}
                    className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-slate-900 dark:text-slate-100 py-1 text-center placeholder:text-slate-400"
                  />
                </div>
                <div className="w-24">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    placeholder="Credits"
                    value={row.credits}
                    onChange={(e) => updateManualRow(row.id, 'credits', e.target.value)}
                    className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:outline-none text-sm text-slate-900 dark:text-slate-100 py-1 text-center placeholder:text-slate-400"
                  />
                </div>
                <button
                  onClick={() => removeManualRow(row.id)}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                  disabled={manualRows.length === 1}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 text-xs text-slate-400 dark:text-slate-500">
            Enter SGPA and total credits for each semester.
          </div>
        </Card>
      )}

      {/* Result */}
      {activeSemesters.length > 0 && result.totalCredits > 0 && (
        <>
          <div className="rounded-xl border border-indigo-100 dark:border-indigo-900 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">
                  CGPA Result
                </p>
                <p className="text-4xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {formatGPA(result.cgpa, precision)}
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

            {/* Percentage */}
            {activeScale && (
              <div className="bg-white/50 dark:bg-slate-900/50 rounded-lg p-3 border border-indigo-100 dark:border-indigo-900">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Percentage ({activeScale.percentageFormulaLabel})</p>
                    <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{formatPercentage(percentage, 2)}</p>
                  </div>
                  <div className="flex items-start gap-1 text-xs text-amber-600 dark:text-amber-400 max-w-[180px] text-right">
                    <AlertCircle size={11} className="mt-0.5 flex-shrink-0" />
                    <span>Verify formula with your university</span>
                  </div>
                </div>
              </div>
            )}

            {/* Breakdown */}
            <button
              onClick={() => setShowBreakdown(!showBreakdown)}
              className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              {showBreakdown ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              {showBreakdown ? 'Hide' : 'Show'} calculation breakdown
            </button>

            {showBreakdown && (
              <div className="rounded-lg bg-white/60 dark:bg-slate-900/60 border border-indigo-100 dark:border-indigo-900 overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-indigo-50 dark:bg-indigo-950/60">
                      <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">Semester</th>
                      <th className="text-center px-3 py-2 font-medium text-slate-600 dark:text-slate-400">Credits</th>
                      <th className="text-center px-3 py-2 font-medium text-slate-600 dark:text-slate-400">SGPA</th>
                      <th className="text-center px-3 py-2 font-medium text-slate-600 dark:text-slate-400">Credits × SGPA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.semesterBreakdown.map((bd, i) => {
                      const credits = bd.semester.isManualEntry ? bd.semester.manualCredits ?? 0 : bd.semester.totalCredits;
                      const sgpa = bd.semester.isManualEntry ? bd.semester.manualSGPA ?? 0 : bd.semester.sgpa;
                      return (
                        <tr key={i} className="border-t border-indigo-50 dark:border-indigo-900/50">
                          <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{bd.semester.name}</td>
                          <td className="px-3 py-2 text-center">{credits}</td>
                          <td className="px-3 py-2 text-center">{formatGPA(sgpa, precision)}</td>
                          <td className="px-3 py-2 text-center font-medium">{bd.weightedPoints.toFixed(2)}</td>
                        </tr>
                      );
                    })}
                    <tr className="border-t-2 border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 font-semibold">
                      <td className="px-3 py-2">Total</td>
                      <td className="px-3 py-2 text-center">{result.totalCredits}</td>
                      <td className="px-3 py-2 text-center"></td>
                      <td className="px-3 py-2 text-center">{result.totalWeightedPoints.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="px-3 py-2 bg-indigo-100/60 dark:bg-indigo-900/40 text-xs text-indigo-700 dark:text-indigo-300 font-mono">
                  CGPA = {result.totalWeightedPoints.toFixed(2)} ÷ {result.totalCredits} = <strong>{formatGPA(result.cgpa, precision)}</strong>
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-400 dark:text-slate-500">
            CGPA = Σ(Semester Credits × Semester SGPA) ÷ Σ(Semester Credits). NOT a simple average of SGPAs.
          </p>
        </>
      )}
    </div>
  );
}
