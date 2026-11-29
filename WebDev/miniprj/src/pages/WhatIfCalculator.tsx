import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Sparkles, TrendingUp, TrendingDown, Minus, Info } from 'lucide-react';
import { useActiveProfile, useActiveScale, useAppStore } from '../store/appStore';
import { computeWhatIfSGPA, computeCGPA, formatGPA } from '../utils/calculations';
import type { WhatIfSubject } from '../types';
import { Card } from '../components/ui/Card';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';

export function WhatIfCalculator() {
  const profile = useActiveProfile();
  const scale = useActiveScale();
  const gradingScales = useAppStore((s) => s.gradingScales);

  const [selectedSemId, setSelectedSemId] = useState<string>('');
  const [whatIfSubjects, setWhatIfSubjects] = useState<WhatIfSubject[]>([]);

  const activeSem = profile?.semesters.find((s) => s.id === selectedSemId);
  const activeScale = scale ?? gradingScales[0];

  const loadSemester = (semId: string) => {
    setSelectedSemId(semId);
    const sem = profile?.semesters.find((s) => s.id === semId);
    if (!sem) return;
    setWhatIfSubjects(
      sem.subjects.map((s) => ({
        id: s.id,
        name: s.name,
        code: s.code,
        credits: s.credits,
        currentGrade: s.grade,
        currentGradePoint: s.gradePoint,
        hypotheticalGrade: s.grade,
        hypotheticalGradePoint: s.gradePoint,
      }))
    );
  };

  const updateHypGrade = (id: string, grade: string) => {
    const mapping = activeScale?.grades.find((g) => g.grade === grade);
    setWhatIfSubjects((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, hypotheticalGrade: grade, hypotheticalGradePoint: mapping?.gradePoint ?? s.hypotheticalGradePoint }
          : s
      )
    );
  };

  const result =
    whatIfSubjects.length > 0
      ? computeWhatIfSGPA(whatIfSubjects)
      : null;

  // CGPA impact
  const cgpaBeforeUpdate = profile ? computeCGPA(profile.semesters).cgpa : 0;
  let cgpaAfterUpdate = cgpaBeforeUpdate;
  if (profile && activeSem && result) {
    const updatedSems = profile.semesters.map((s) => {
      if (s.id !== activeSem.id) return s;
      return { ...s, sgpa: result.hypotheticalSGPA, totalCredits: activeSem.totalCredits };
    });
    cgpaAfterUpdate = computeCGPA(updatedSems).cgpa;
  }

  const precision = profile?.decimalPrecision ?? 2;
  const gradeOptions = activeScale?.grades.map((g) => ({ value: g.grade, label: `${g.grade} (${g.gradePoint})` })) ?? [];

  const semOptions = (profile?.semesters ?? []).map((s) => ({
    value: s.id,
    label: s.name,
  }));

  return (
    <div className="p-4 md:p-6 space-y-5 pb-24 md:pb-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">What-If Calculator</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          See how different grades would affect your SGPA and CGPA.
        </p>
      </div>

      {/* Select semester */}
      {!profile || semOptions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Save at least one semester in the SGPA Calculator to use What-If analysis.
        </div>
      ) : (
        <>
          <Card>
            <Select
              id="whatif-sem"
              label="Select Semester to Analyze"
              options={semOptions}
              placeholder="Choose a semester..."
              value={selectedSemId}
              onChange={(e) => loadSemester(e.target.value)}
            />
          </Card>

          {whatIfSubjects.length > 0 && (
            <>
              <Card title="Hypothetical Grade Changes">
                <div className="overflow-x-auto -mx-5 px-5">
                  <table className="w-full text-sm min-w-[480px]">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800">
                        <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400 pr-3">Subject</th>
                        <th className="text-center pb-2 font-medium text-slate-500 dark:text-slate-400 pr-3 w-20">Credits</th>
                        <th className="text-center pb-2 font-medium text-slate-500 dark:text-slate-400 pr-3 w-28">Current Grade</th>
                        <th className="text-center pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">What-If Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                      {whatIfSubjects.map((sub) => {
                        const changed = sub.hypotheticalGrade !== sub.currentGrade;
                        return (
                          <tr key={sub.id} className={changed ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''}>
                            <td className="py-2.5 pr-3">
                              <p className="font-medium text-slate-900 dark:text-slate-100 text-sm">{sub.name}</p>
                              {sub.code && <p className="text-xs text-slate-500 dark:text-slate-400">{sub.code}</p>}
                            </td>
                            <td className="py-2.5 pr-3 text-center text-slate-600 dark:text-slate-400">{sub.credits}</td>
                            <td className="py-2.5 pr-3 text-center">
                              <Badge variant={sub.currentGradePoint === 0 ? 'danger' : 'default'}>
                                {sub.currentGrade} ({sub.currentGradePoint})
                              </Badge>
                            </td>
                            <td className="py-2.5 text-center">
                              <select
                                value={sub.hypotheticalGrade}
                                onChange={(e) => updateHypGrade(sub.id, e.target.value)}
                                className={`text-xs rounded-md border px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer ${
                                  changed
                                    ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {gradeOptions.map((opt) => (
                                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>

              {result && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* SGPA */}
                  <div className="rounded-xl border border-indigo-100 dark:border-indigo-900 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 p-5">
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">SGPA Impact</p>
                    <div className="flex items-end gap-4 mt-2">
                      <div>
                        <p className="text-xs text-slate-500">Current</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{formatGPA(result.currentSGPA, precision)}</p>
                      </div>
                      <div className="flex items-center gap-1 text-sm font-medium">
                        {result.diff > 0 ? (
                          <TrendingUp className="text-emerald-500" size={18} />
                        ) : result.diff < 0 ? (
                          <TrendingDown className="text-red-500" size={18} />
                        ) : (
                          <Minus className="text-slate-400" size={18} />
                        )}
                        <span className={result.diff > 0 ? 'text-emerald-600' : result.diff < 0 ? 'text-red-500' : 'text-slate-400'}>
                          {result.diff > 0 ? '+' : ''}{result.diff.toFixed(precision)}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">What-If</p>
                        <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">{formatGPA(result.hypotheticalSGPA, precision)}</p>
                      </div>
                    </div>
                  </div>

                  {/* CGPA */}
                  <div className="rounded-xl border border-emerald-100 dark:border-emerald-900 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 p-5">
                    <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">CGPA Impact</p>
                    <div className="flex items-end gap-4 mt-2">
                      <div>
                        <p className="text-xs text-slate-500">Current</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{formatGPA(cgpaBeforeUpdate, precision)}</p>
                      </div>
                      <div className="flex items-center gap-1 text-sm font-medium">
                        {cgpaAfterUpdate > cgpaBeforeUpdate ? (
                          <TrendingUp className="text-emerald-500" size={18} />
                        ) : cgpaAfterUpdate < cgpaBeforeUpdate ? (
                          <TrendingDown className="text-red-500" size={18} />
                        ) : (
                          <Minus className="text-slate-400" size={18} />
                        )}
                        <span className={cgpaAfterUpdate > cgpaBeforeUpdate ? 'text-emerald-600' : cgpaAfterUpdate < cgpaBeforeUpdate ? 'text-red-500' : 'text-slate-400'}>
                          {cgpaAfterUpdate > cgpaBeforeUpdate ? '+' : ''}{(cgpaAfterUpdate - cgpaBeforeUpdate).toFixed(precision)}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">What-If</p>
                        <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{formatGPA(cgpaAfterUpdate, precision)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
