import type {
  Subject,
  Semester,
  SGPAResult,
  SubjectBreakdown,
  CGPAResult,
  SemesterBreakdown,
  WhatIfSubject,
  TargetSGPAResult,
  DashboardStats,
  GradingScale,
  AcademicProfile,
} from '../types';

// ─── SGPA ───────────────────────────────────────────────────────────────────

export function computeSGPA(subjects: Subject[]): SGPAResult {
  const validSubjects = subjects.filter(
    (s) => s.credits > 0 && s.gradePoint >= 0
  );

  const totalCredits = validSubjects.reduce((sum, s) => sum + s.credits, 0);

  if (totalCredits === 0) {
    return {
      sgpa: 0,
      totalCredits: 0,
      totalWeightedPoints: 0,
      subjectBreakdown: [],
    };
  }

  const totalWeightedPoints = validSubjects.reduce(
    (sum, s) => sum + s.credits * s.gradePoint,
    0
  );

  const sgpa = totalWeightedPoints / totalCredits;

  const subjectBreakdown: SubjectBreakdown[] = validSubjects.map((s) => {
    const weightedPoints = s.credits * s.gradePoint;
    return {
      subject: s,
      weightedPoints,
      contribution: (weightedPoints / totalWeightedPoints) * 100,
    };
  });

  return { sgpa, totalCredits, totalWeightedPoints, subjectBreakdown };
}

// ─── CGPA ───────────────────────────────────────────────────────────────────

export function computeCGPA(semesters: Semester[]): CGPAResult {
  const validSemesters = semesters.filter((sem) => {
    if (sem.isManualEntry) return (sem.manualCredits ?? 0) > 0;
    return sem.totalCredits > 0;
  });

  const totalCredits = validSemesters.reduce((sum, sem) => {
    return sum + (sem.isManualEntry ? (sem.manualCredits ?? 0) : sem.totalCredits);
  }, 0);

  if (totalCredits === 0) {
    return {
      cgpa: 0,
      totalCredits: 0,
      totalWeightedPoints: 0,
      semesterBreakdown: [],
      percentage: 0,
    };
  }

  const totalWeightedPoints = validSemesters.reduce((sum, sem) => {
    const credits = sem.isManualEntry ? (sem.manualCredits ?? 0) : sem.totalCredits;
    const sgpa = sem.isManualEntry ? (sem.manualSGPA ?? 0) : sem.sgpa;
    return sum + credits * sgpa;
  }, 0);

  const cgpa = totalWeightedPoints / totalCredits;

  const semesterBreakdown: SemesterBreakdown[] = validSemesters.map((sem) => {
    const credits = sem.isManualEntry ? (sem.manualCredits ?? 0) : sem.totalCredits;
    const sgpa = sem.isManualEntry ? (sem.manualSGPA ?? 0) : sem.sgpa;
    const weightedPoints = credits * sgpa;
    return {
      semester: sem,
      weightedPoints,
      contribution: (weightedPoints / totalWeightedPoints) * 100,
    };
  });

  return {
    cgpa,
    totalCredits,
    totalWeightedPoints,
    semesterBreakdown,
    percentage: 0, // caller should use computePercentage
  };
}

// ─── PERCENTAGE ─────────────────────────────────────────────────────────────

export function computePercentage(cgpa: number, formula: string): number {
  try {
    // Safe evaluation: only allow math with `cgpa`
    const sanitized = formula.replace(/[^0-9cgpa\s\+\-\*\/\(\)\.]/gi, '');
    // eslint-disable-next-line no-new-func
    const fn = new Function('cgpa', `return ${sanitized};`);
    const result = fn(cgpa);
    if (typeof result !== 'number' || isNaN(result)) return 0;
    return Math.max(0, Math.min(100, result));
  } catch {
    return 0;
  }
}

// ─── TARGET SGPA ─────────────────────────────────────────────────────────────

export function computeTargetSGPA(params: {
  currentCGPA: number;
  currentTotalCredits: number;
  targetCGPA: number;
  remainingSemesters: number;
  creditsPerSemester: number;
  maxGPA: number;
}): TargetSGPAResult {
  const {
    currentCGPA,
    currentTotalCredits,
    targetCGPA,
    remainingSemesters,
    creditsPerSemester,
    maxGPA,
  } = params;

  const remainingCredits = remainingSemesters * creditsPerSemester;
  const currentWeightedSum = currentCGPA * currentTotalCredits;
  const targetWeightedSum = targetCGPA * (currentTotalCredits + remainingCredits);
  const requiredWeightedPoints = targetWeightedSum - currentWeightedSum;

  const requiredSGPA =
    remainingCredits > 0 ? requiredWeightedPoints / remainingCredits : 0;

  return {
    requiredSGPA: Math.max(0, requiredSGPA),
    isAchievable: requiredSGPA <= maxGPA && requiredSGPA >= 0,
    currentCGPA,
    targetCGPA,
    remainingCredits,
    currentTotalCredits,
    currentWeightedSum,
  };
}

// ─── WHAT-IF ─────────────────────────────────────────────────────────────────

export function computeWhatIfSGPA(subjects: WhatIfSubject[]): {
  currentSGPA: number;
  hypotheticalSGPA: number;
  diff: number;
} {
  const totalCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
  if (totalCredits === 0)
    return { currentSGPA: 0, hypotheticalSGPA: 0, diff: 0 };

  const currentWeighted = subjects.reduce(
    (sum, s) => sum + s.credits * s.currentGradePoint,
    0
  );
  const hypotheticalWeighted = subjects.reduce(
    (sum, s) => sum + s.credits * s.hypotheticalGradePoint,
    0
  );

  const currentSGPA = currentWeighted / totalCredits;
  const hypotheticalSGPA = hypotheticalWeighted / totalCredits;

  return { currentSGPA, hypotheticalSGPA, diff: hypotheticalSGPA - currentSGPA };
}

// ─── DASHBOARD STATS ─────────────────────────────────────────────────────────

export function computeDashboardStats(
  profile: AcademicProfile | null,
  scale: GradingScale | null
): DashboardStats {
  if (!profile || profile.semesters.length === 0) {
    return {
      currentCGPA: 0,
      latestSGPA: 0,
      totalCredits: 0,
      completedSemesters: 0,
      pendingBacklogs: 0,
      percentage: 0,
    };
  }

  const cgpaResult = computeCGPA(profile.semesters);
  const latestSem = [...profile.semesters].sort(
    (a, b) => new Date(b.completedOn || 0).getTime() - new Date(a.completedOn || 0).getTime()
  )[0];
  const latestSGPA = latestSem
    ? latestSem.isManualEntry
      ? latestSem.manualSGPA ?? 0
      : latestSem.sgpa
    : 0;

  const pendingBacklogs = profile.semesters.reduce((count, sem) => {
    return (
      count +
      sem.subjects.filter((s) => s.isBacklog && !s.backlogCleared).length
    );
  }, 0);

  const percentage = scale
    ? computePercentage(cgpaResult.cgpa, scale.percentageFormula)
    : 0;

  return {
    currentCGPA: cgpaResult.cgpa,
    latestSGPA,
    totalCredits: cgpaResult.totalCredits,
    completedSemesters: profile.semesters.length,
    pendingBacklogs,
    percentage,
  };
}

// ─── FORMATTING ─────────────────────────────────────────────────────────────

export function formatGPA(value: number, precision: number = 2): string {
  return value.toFixed(precision);
}

export function formatPercentage(value: number, precision: number = 2): string {
  return value.toFixed(precision) + '%';
}
