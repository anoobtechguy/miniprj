import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Trash2,
  Edit2,
  AlertCircle,
  CheckCircle,
  Plus,
  History as HistoryIcon,
} from 'lucide-react';
import { useActiveProfile, useActiveScale, useAppStore } from '../store/appStore';
import { formatGPA } from '../utils/calculations';
import type { Semester, Subject } from '../types';
import { Button } from '../components/ui/Button';
import { Badge, GradeBadge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';

export function AcademicHistory() {
  const profile = useActiveProfile();
  const scale = useActiveScale();
  const { deleteSemester, updateSubject } = useAppStore();
  const toast = useToast();

  const [expandedSems, setExpandedSems] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const toggleSem = (id: string) => {
    setExpandedSems((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleDelete = () => {
    if (!profile || !deleteTarget) return;
    deleteSemester(profile.id, deleteTarget);
    setDeleteTarget(null);
    toast.success('Semester deleted.');
  };

  const toggleBacklog = (semId: string, sub: Subject) => {
    if (!profile) return;
    updateSubject(profile.id, semId, sub.id, {
      backlogCleared: !sub.backlogCleared,
    });
    toast.success(sub.backlogCleared ? 'Backlog re-opened.' : 'Backlog marked as cleared!');
  };

  const precision = profile?.decimalPrecision ?? 2;

  return (
    <div className="p-4 md:p-6 space-y-4 pb-24 md:pb-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Academic History</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            All saved semesters, subjects, and backlog tracking.
          </p>
        </div>
      </div>

      {!profile || profile.semesters.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <HistoryIcon className="text-slate-300 dark:text-slate-700 mb-4" size={40} />
          <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300 mb-1">No history yet</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Save a semester from the SGPA Calculator to see it here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {[...profile.semesters].reverse().map((sem) => {
            const semSGPA = sem.isManualEntry ? sem.manualSGPA ?? 0 : sem.sgpa;
            const credits = sem.isManualEntry ? sem.manualCredits ?? 0 : sem.totalCredits;
            const isExpanded = expandedSems.has(sem.id);
            const backlogs = sem.subjects.filter((s) => s.isBacklog);
            const pendingBacklogs = backlogs.filter((s) => !s.backlogCleared);

            return (
              <div
                key={sem.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden"
              >
                {/* Semester header */}
                <div
                  className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  onClick={() => toggleSem(sem.id)}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 dark:text-slate-500">
                      {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{sem.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-slate-500 dark:text-slate-400">{credits} credits</span>
                        {!sem.isManualEntry && (
                          <span className="text-xs text-slate-400 dark:text-slate-500">· {sem.subjects.length} subjects</span>
                        )}
                        {pendingBacklogs.length > 0 && (
                          <Badge variant="warning" size="sm">{pendingBacklogs.length} backlog</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={semSGPA >= 8 ? 'success' : semSGPA >= 6 ? 'indigo' : semSGPA >= 5 ? 'warning' : 'danger'}>
                      SGPA {formatGPA(semSGPA, precision)}
                    </Badge>
                    <button
                      onClick={(e) => { e.stopPropagation(); setDeleteTarget(sem.id); }}
                      className="text-slate-400 hover:text-red-500 transition-colors p-1"
                      title="Delete semester"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Subject list */}
                {isExpanded && !sem.isManualEntry && (
                  <div className="border-t border-slate-100 dark:border-slate-800 overflow-x-auto">
                    <table className="w-full text-sm min-w-[480px]">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/50">
                          <th className="text-left px-5 py-2.5 font-medium text-slate-500 dark:text-slate-400 text-xs">Subject</th>
                          <th className="text-left px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400 text-xs w-24">Code</th>
                          <th className="text-center px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400 text-xs w-16">Credits</th>
                          <th className="text-center px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400 text-xs w-24">Grade</th>
                          <th className="text-center px-3 py-2.5 font-medium text-slate-500 dark:text-slate-400 text-xs w-24">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                        {sem.subjects.map((sub) => (
                          <tr key={sub.id} className={sub.isBacklog && !sub.backlogCleared ? 'bg-amber-50/50 dark:bg-amber-950/20' : ''}>
                            <td className="px-5 py-2.5">
                              <p className="font-medium text-slate-900 dark:text-slate-100">{sub.name}</p>
                            </td>
                            <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 text-xs">{sub.code ?? '—'}</td>
                            <td className="px-3 py-2.5 text-center text-slate-600 dark:text-slate-400">{sub.credits}</td>
                            <td className="px-3 py-2.5 text-center">
                              {scale ? (
                                <GradeBadge grade={sub.grade} gradePoint={sub.gradePoint} maxGPA={scale.maxGPA} />
                              ) : (
                                <Badge>{sub.grade}</Badge>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              {sub.isBacklog ? (
                                <button
                                  onClick={() => toggleBacklog(sem.id, sub)}
                                  className="flex items-center gap-1 mx-auto"
                                  title={sub.backlogCleared ? 'Mark as pending' : 'Mark as cleared'}
                                >
                                  {sub.backlogCleared ? (
                                    <Badge variant="success" size="sm">
                                      <CheckCircle size={10} className="mr-0.5" /> Cleared
                                    </Badge>
                                  ) : (
                                    <Badge variant="warning" size="sm">
                                      <AlertCircle size={10} className="mr-0.5" /> Backlog
                                    </Badge>
                                  )}
                                </button>
                              ) : (
                                <Badge variant="success" size="sm">Passed</Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Edit history */}
                    {sem.editHistory.length > 0 && (
                      <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Edit History</p>
                        <div className="space-y-1">
                          {sem.editHistory.map((entry, i) => (
                            <p key={i} className="text-xs text-slate-400 dark:text-slate-500">
                              {new Date(entry.timestamp).toLocaleString()} — {entry.description}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {isExpanded && sem.isManualEntry && (
                  <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
                    Manually entered semester. SGPA: {formatGPA(sem.manualSGPA ?? 0, precision)}, Credits: {sem.manualCredits ?? 0}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Semester"
        message="Are you sure you want to delete this semester? This will affect your CGPA calculation. This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
}
