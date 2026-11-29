import { useState } from 'react';
import { Target, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { useActiveProfile, useActiveScale, useAppStore } from '../store/appStore';
import { computeCGPA, computeTargetSGPA, formatGPA } from '../utils/calculations';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export function TargetCGPA() {
  const profile = useActiveProfile();
  const scale = useActiveScale();

  const [targetCGPA, setTargetCGPA] = useState('');
  const [remainingSems, setRemainingSems] = useState('');
  const [creditsPerSem, setCreditsPerSem] = useState('20');

  const precision = profile?.decimalPrecision ?? 2;
  const maxGPA = scale?.maxGPA ?? 10;

  const currentResult = profile ? computeCGPA(profile.semesters) : null;
  const currentCGPA = currentResult?.cgpa ?? 0;
  const currentCredits = currentResult?.totalCredits ?? 0;

  const target = parseFloat(targetCGPA);
  const remSems = parseInt(remainingSems);
  const cps = parseFloat(creditsPerSem);

  const isValid = !isNaN(target) && !isNaN(remSems) && !isNaN(cps) && target > 0 && remSems > 0 && cps > 0;

  const targetResult = isValid
    ? computeTargetSGPA({
        currentCGPA,
        currentTotalCredits: currentCredits,
        targetCGPA: target,
        remainingSemesters: remSems,
        creditsPerSemester: cps,
        maxGPA,
      })
    : null;

  return (
    <div className="p-4 md:p-6 space-y-5 pb-24 md:pb-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Target CGPA</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Calculate the SGPA you need in future semesters to reach your target CGPA.
        </p>
      </div>

      {/* Current status */}
      {profile && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Current CGPA</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {formatGPA(currentCGPA, precision)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{currentCredits} credits done</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Semesters Done</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {profile.semesters.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">semesters</p>
          </div>
        </div>
      )}

      {/* Input */}
      <Card title="Set Your Target">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            id="target-cgpa"
            label={`Target CGPA (max ${maxGPA})`}
            type="number"
            min={0}
            max={maxGPA}
            step={0.01}
            placeholder={`e.g. ${maxGPA === 10 ? '8.5' : '3.5'}`}
            value={targetCGPA}
            onChange={(e) => setTargetCGPA(e.target.value)}
            error={
              targetCGPA && parseFloat(targetCGPA) > maxGPA
                ? `Max allowed is ${maxGPA}`
                : undefined
            }
          />
          <Input
            id="remaining-sems"
            label="Remaining Semesters"
            type="number"
            min={1}
            step={1}
            placeholder="e.g. 4"
            value={remainingSems}
            onChange={(e) => setRemainingSems(e.target.value)}
          />
          <Input
            id="credits-per-sem"
            label="Credits per Semester"
            type="number"
            min={1}
            step={1}
            placeholder="e.g. 20"
            value={creditsPerSem}
            onChange={(e) => setCreditsPerSem(e.target.value)}
          />
        </div>
      </Card>

      {/* Result */}
      {targetResult && (
        <div
          className={`rounded-xl border p-5 ${
            targetResult.isAchievable
              ? 'border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40'
              : 'border-red-200 dark:border-red-800 bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950/40 dark:to-orange-950/40'
          }`}
        >
          <div className="flex items-center gap-2 mb-4">
            {targetResult.isAchievable ? (
              <CheckCircle className="text-emerald-600 dark:text-emerald-400" size={18} />
            ) : (
              <AlertTriangle className="text-red-600 dark:text-red-400" size={18} />
            )}
            <span
              className={`text-sm font-semibold ${
                targetResult.isAchievable
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {targetResult.isAchievable ? 'Target is achievable!' : 'Target may not be achievable'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="text-center p-3 bg-white/60 dark:bg-slate-900/60 rounded-lg border border-white/80 dark:border-slate-700/40">
              <p className="text-xs text-slate-500 dark:text-slate-400">Required SGPA per Sem</p>
              <p className={`text-3xl font-bold mt-1 ${
                targetResult.isAchievable
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {formatGPA(targetResult.requiredSGPA, precision)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {targetResult.isAchievable
                  ? `out of ${maxGPA}`
                  : `exceeds max ${maxGPA}`}
              </p>
            </div>
            <div className="text-center p-3 bg-white/60 dark:bg-slate-900/60 rounded-lg border border-white/80 dark:border-slate-700/40">
              <p className="text-xs text-slate-500 dark:text-slate-400">Remaining Credits</p>
              <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {targetResult.remainingCredits}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">credits ahead</p>
            </div>
            <div className="text-center p-3 bg-white/60 dark:bg-slate-900/60 rounded-lg border border-white/80 dark:border-slate-700/40">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Credits (after)</p>
              <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {targetResult.currentTotalCredits + targetResult.remainingCredits}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">credits total</p>
            </div>
          </div>

          {/* Formula explanation */}
          <div className="mt-4 p-3 bg-white/40 dark:bg-slate-900/40 rounded-lg border border-white/60 dark:border-slate-700/30 font-mono text-xs text-slate-700 dark:text-slate-300">
            Required SGPA = (Target CGPA × Total Credits − Current Weighted Points) ÷ Remaining Credits
            <br />
            = ({target} × {targetResult.currentTotalCredits + targetResult.remainingCredits} − {targetResult.currentWeightedSum.toFixed(2)}) ÷ {targetResult.remainingCredits}
            <br />
            = <strong>{formatGPA(targetResult.requiredSGPA, precision)}</strong>
          </div>

          {!targetResult.isAchievable && (
            <div className="mt-3 flex items-start gap-2 text-xs text-red-700 dark:text-red-400">
              <Info size={12} className="mt-0.5 flex-shrink-0" />
              <span>
                The required SGPA exceeds the maximum ({maxGPA}) for your grading scale. Try a lower target or add more semesters.
              </span>
            </div>
          )}
        </div>
      )}

      {!profile || profile.semesters.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Save at least one semester to auto-fill your current CGPA.
        </div>
      ) : null}
    </div>
  );
}
