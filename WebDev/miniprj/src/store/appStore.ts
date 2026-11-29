import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import type {
  AppState,
  AcademicProfile,
  Semester,
  Subject,
  GradingScale,
} from '../types';
import { DEFAULT_GRADING_SCALES } from '../utils/gradingScales';
import { computeSGPA } from '../utils/calculations';

interface Actions {
  // Profile
  addProfile: (name: string, gradingScaleId: string, university?: string, course?: string) => string;
  updateProfile: (id: string, updates: Partial<Omit<AcademicProfile, 'id' | 'semesters' | 'createdAt'>>) => void;
  deleteProfile: (id: string) => void;
  setActiveProfile: (id: string) => void;

  // Semester
  addSemester: (profileId: string, semester: Omit<Semester, 'id' | 'editHistory'>) => string;
  updateSemester: (profileId: string, semesterId: string, updates: Partial<Semester>, changeDesc?: string) => void;
  deleteSemester: (profileId: string, semesterId: string) => void;

  // Subject
  addSubject: (profileId: string, semesterId: string, subject: Omit<Subject, 'id'>) => void;
  updateSubject: (profileId: string, semesterId: string, subjectId: string, updates: Partial<Subject>) => void;
  deleteSubject: (profileId: string, semesterId: string, subjectId: string) => void;

  // Grading Scales
  addGradingScale: (scale: Omit<GradingScale, 'id'>) => string;
  updateGradingScale: (id: string, updates: Partial<GradingScale>) => void;
  deleteGradingScale: (id: string) => void;

  // Settings
  setTheme: (theme: AppState['theme']) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  // Data management
  resetProfile: (profileId: string) => void;
  resetAll: () => void;
  importState: (state: Partial<AppState>) => void;
}

type Store = AppState & Actions;

function recomputeSemester(sem: Semester): Semester {
  if (sem.isManualEntry) return sem;
  const result = computeSGPA(sem.subjects);
  return {
    ...sem,
    sgpa: result.sgpa,
    totalCredits: result.totalCredits,
    earnedCredits: sem.subjects
      .filter((s) => s.gradePoint > 0)
      .reduce((sum, s) => sum + s.credits, 0),
  };
}

const DEFAULT_PROFILE_ID = uuidv4();

export const useAppStore = create<Store>()(
  persist(
    (set, get) => ({
      profiles: [],
      activeProfileId: null,
      gradingScales: DEFAULT_GRADING_SCALES,
      theme: 'system',
      sidebarCollapsed: false,

      // ── Profile ──────────────────────────────────────────────────────────
      addProfile: (name, gradingScaleId, university, course) => {
        const id = uuidv4();
        const now = new Date().toISOString();
        const profile: AcademicProfile = {
          id,
          name,
          gradingScaleId,
          university,
          course,
          semesters: [],
          decimalPrecision: 2,
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({
          profiles: [...s.profiles, profile],
          activeProfileId: s.activeProfileId ?? id,
        }));
        return id;
      },

      updateProfile: (id, updates) => {
        set((s) => ({
          profiles: s.profiles.map((p) =>
            p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
          ),
        }));
      },

      deleteProfile: (id) => {
        set((s) => {
          const profiles = s.profiles.filter((p) => p.id !== id);
          const activeProfileId =
            s.activeProfileId === id ? (profiles[0]?.id ?? null) : s.activeProfileId;
          return { profiles, activeProfileId };
        });
      },

      setActiveProfile: (id) => set({ activeProfileId: id }),

      // ── Semester ──────────────────────────────────────────────────────────
      addSemester: (profileId, semester) => {
        const id = uuidv4();
        const newSem: Semester = {
          ...semester,
          id,
          editHistory: [],
        };
        const computed = recomputeSemester(newSem);
        set((s) => ({
          profiles: s.profiles.map((p) =>
            p.id === profileId
              ? { ...p, semesters: [...p.semesters, computed], updatedAt: new Date().toISOString() }
              : p
          ),
        }));
        return id;
      },

      updateSemester: (profileId, semesterId, updates, changeDesc) => {
        set((s) => ({
          profiles: s.profiles.map((p) => {
            if (p.id !== profileId) return p;
            return {
              ...p,
              updatedAt: new Date().toISOString(),
              semesters: p.semesters.map((sem) => {
                if (sem.id !== semesterId) return sem;
                const updated = recomputeSemester({
                  ...sem,
                  ...updates,
                  editHistory: changeDesc
                    ? [
                        ...sem.editHistory,
                        {
                          timestamp: new Date().toISOString(),
                          description: changeDesc,
                        },
                      ]
                    : sem.editHistory,
                });
                return updated;
              }),
            };
          }),
        }));
      },

      deleteSemester: (profileId, semesterId) => {
        set((s) => ({
          profiles: s.profiles.map((p) =>
            p.id === profileId
              ? { ...p, semesters: p.semesters.filter((sem) => sem.id !== semesterId), updatedAt: new Date().toISOString() }
              : p
          ),
        }));
      },

      // ── Subject ───────────────────────────────────────────────────────────
      addSubject: (profileId, semesterId, subject) => {
        const id = uuidv4();
        get().updateSemester(
          profileId,
          semesterId,
          {
            subjects: [
              ...(get().profiles.find((p) => p.id === profileId)?.semesters.find((s) => s.id === semesterId)?.subjects ?? []),
              { ...subject, id },
            ],
          }
        );
      },

      updateSubject: (profileId, semesterId, subjectId, updates) => {
        const profile = get().profiles.find((p) => p.id === profileId);
        const sem = profile?.semesters.find((s) => s.id === semesterId);
        if (!sem) return;
        get().updateSemester(profileId, semesterId, {
          subjects: sem.subjects.map((s) =>
            s.id === subjectId ? { ...s, ...updates } : s
          ),
        });
      },

      deleteSubject: (profileId, semesterId, subjectId) => {
        const profile = get().profiles.find((p) => p.id === profileId);
        const sem = profile?.semesters.find((s) => s.id === semesterId);
        if (!sem) return;
        get().updateSemester(profileId, semesterId, {
          subjects: sem.subjects.filter((s) => s.id !== subjectId),
        });
      },

      // ── Grading Scales ────────────────────────────────────────────────────
      addGradingScale: (scale) => {
        const id = uuidv4();
        set((s) => ({ gradingScales: [...s.gradingScales, { ...scale, id }] }));
        return id;
      },

      updateGradingScale: (id, updates) => {
        set((s) => ({
          gradingScales: s.gradingScales.map((gs) =>
            gs.id === id ? { ...gs, ...updates } : gs
          ),
        }));
      },

      deleteGradingScale: (id) => {
        set((s) => ({
          gradingScales: s.gradingScales.filter((gs) => !gs.isBuiltIn || gs.id !== id),
        }));
      },

      // ── Settings ───────────────────────────────────────────────────────────
      setTheme: (theme) => set({ theme }),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      // ── Data Management ────────────────────────────────────────────────────
      resetProfile: (profileId) => {
        set((s) => ({
          profiles: s.profiles.map((p) =>
            p.id === profileId ? { ...p, semesters: [], updatedAt: new Date().toISOString() } : p
          ),
        }));
      },

      resetAll: () => {
        set({
          profiles: [],
          activeProfileId: null,
          gradingScales: DEFAULT_GRADING_SCALES,
        });
      },

      importState: (incoming) => {
        set((s) => ({
          profiles: incoming.profiles ?? s.profiles,
          activeProfileId: incoming.activeProfileId ?? s.activeProfileId,
          gradingScales: incoming.gradingScales
            ? [...DEFAULT_GRADING_SCALES, ...incoming.gradingScales.filter((gs) => !gs.isBuiltIn)]
            : s.gradingScales,
          theme: incoming.theme ?? s.theme,
        }));
      },
    }),
    {
      name: 'gradecalc-storage',
      version: 1,
    }
  )
);

// Selector hooks
export const useActiveProfile = () => {
  const profiles = useAppStore((s) => s.profiles);
  const activeProfileId = useAppStore((s) => s.activeProfileId);
  return profiles.find((p) => p.id === activeProfileId) ?? null;
};

export const useActiveScale = () => {
  const gradingScales = useAppStore((s) => s.gradingScales);
  const profile = useActiveProfile();
  return gradingScales.find((gs) => gs.id === profile?.gradingScaleId) ?? null;
};

export { DEFAULT_PROFILE_ID };
