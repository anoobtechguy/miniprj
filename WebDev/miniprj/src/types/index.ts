export interface GradeMapping {
  grade: string;
  gradePoint: number;
  label?: string; // e.g. "Outstanding", "Excellent"
  minPercentage?: number;
  maxPercentage?: number;
}

export interface GradingScale {
  id: string;
  name: string;
  description?: string;
  maxGPA: number; // 10 or 4
  grades: GradeMapping[];
  percentageFormula: string; // JS expression using `cgpa`, e.g. "(cgpa - 0.5) * 10"
  percentageFormulaLabel: string; // Human-readable, e.g. "(CGPA - 0.5) × 10"
  isBuiltIn?: boolean; // Cannot be deleted
}

export interface Subject {
  id: string;
  name: string;
  code?: string;
  credits: number;
  grade: string;
  gradePoint: number;
  isBacklog?: boolean;
  backlogCleared?: boolean;
  backlogClearedSemId?: string;
}

export interface EditEntry {
  timestamp: string;
  description: string;
  previousValue?: unknown;
  newValue?: unknown;
}

export interface Semester {
  id: string;
  name: string; // e.g. "Semester 1" or "Fall 2024"
  subjects: Subject[];
  sgpa: number; // computed
  totalCredits: number; // computed
  earnedCredits: number; // credits from non-backlog/passed subjects
  isManualEntry: boolean;
  manualSGPA?: number;
  manualCredits?: number;
  gradingScaleId: string; // which scale was used
  completedOn?: string; // ISO date
  notes?: string;
  editHistory: EditEntry[];
}

export interface AcademicProfile {
  id: string;
  name: string; // e.g. "B.Tech CSE - VTU"
  university?: string;
  course?: string;
  gradingScaleId: string;
  semesters: Semester[];
  decimalPrecision: number; // 1-4, default 2
  createdAt: string;
  updatedAt: string;
}

export interface AppState {
  profiles: AcademicProfile[];
  activeProfileId: string | null;
  gradingScales: GradingScale[];
  theme: 'light' | 'dark' | 'system';
  sidebarCollapsed: boolean;
}

// Computed/derived types for display
export interface SGPAResult {
  sgpa: number;
  totalCredits: number;
  totalWeightedPoints: number;
  subjectBreakdown: SubjectBreakdown[];
}

export interface SubjectBreakdown {
  subject: Subject;
  weightedPoints: number;
  contribution: number; // percentage contribution to SGPA
}

export interface CGPAResult {
  cgpa: number;
  totalCredits: number;
  totalWeightedPoints: number;
  semesterBreakdown: SemesterBreakdown[];
  percentage: number;
}

export interface SemesterBreakdown {
  semester: Semester;
  weightedPoints: number;
  contribution: number;
}

export interface WhatIfSubject {
  id: string;
  name: string;
  code?: string;
  credits: number;
  currentGrade: string;
  currentGradePoint: number;
  hypotheticalGrade: string;
  hypotheticalGradePoint: number;
}

export interface TargetSGPAResult {
  requiredSGPA: number;
  isAchievable: boolean;
  currentCGPA: number;
  targetCGPA: number;
  remainingCredits: number;
  currentTotalCredits: number;
  currentWeightedSum: number;
}

export interface DashboardStats {
  currentCGPA: number;
  latestSGPA: number;
  totalCredits: number;
  completedSemesters: number;
  pendingBacklogs: number;
  percentage: number;
}
