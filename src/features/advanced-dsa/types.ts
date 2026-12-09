import type { Enums } from '@/services/supabase/database.types';

export type AdvancedDifficulty = Enums<'advanced_difficulty'>;
export type AdvancedProblemStatus = Enums<'advanced_problem_status'>;
export type AdvancedAttemptOutcome = Enums<'advanced_attempt_outcome'>;
export type AdvancedRevisionStatus = Enums<'advanced_revision_status'>;
export type AdvancedRevisionOutcome = Enums<'advanced_revision_outcome'>;

export interface AdvancedCategorySummary {
  id: string;
  slug: string;
  title: string;
}

export interface AdvancedCategory extends AdvancedCategorySummary {
  description: string;
  sortOrder: number;
}

export interface AdvancedSource {
  id: string;
  providerId: string;
  externalId: string;
  url: string | null;
  isPrimary: boolean;
}

export interface AdvancedProblem {
  id: string;
  phaseId: string;
  slug: string;
  title: string;
  platform: string;
  externalId: string;
  url: string | null;
  platformDifficulty: string | null;
  internalDifficulty: AdvancedDifficulty;
  description: string;
  techniques: string[];
  prerequisites: string[];
  estimatedMinutes: number | null;
  categories: AdvancedCategorySummary[];
  sources: AdvancedSource[];
}

export interface AdvancedPhase {
  id: string;
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
  problems: AdvancedProblem[];
}

export interface AdvancedProgress {
  id: string | null;
  userTrackerId: string;
  problemId: string;
  status: AdvancedProblemStatus;
  approach: string;
  solution: string;
  notes: string;
  timeComplexity: string;
  spaceComplexity: string;
  timeSpentMinutes: number | null;
  hintsUsed: number;
  solvedIndependently: boolean;
  lastAttemptedAt: string | null;
  solvedAt: string | null;
  updatedAt: string | null;
}

export interface AdvancedAttempt {
  id: string;
  userTrackerId: string;
  problemId: string;
  outcome: AdvancedAttemptOutcome;
  approach: string;
  solution: string;
  notes: string;
  timeComplexity: string;
  spaceComplexity: string;
  timeSpentMinutes: number | null;
  hintsUsed: number;
  solvedIndependently: boolean;
  attemptedAt: string;
}

export interface AdvancedRevision {
  id: string;
  userTrackerId: string;
  problemId: string;
  dueAt: string;
  intervalDays: number;
  intervalIndex: number;
  status: AdvancedRevisionStatus;
  outcome: AdvancedRevisionOutcome | null;
  notes: string;
  completedAt: string | null;
  createdAt: string;
}

export interface AdvancedSettings {
  revisionIntervals: number[];
}

export interface AdvancedProblemView extends AdvancedProblem {
  phaseTitle: string;
  progress: AdvancedProgress;
  nextRevision: AdvancedRevision | null;
  attemptCount: number;
}

export interface AdvancedCategoryProgress {
  category: AdvancedCategorySummary;
  total: number;
  solved: number;
  attempted: number;
  needsRevision: number;
  percent: number;
}

export interface AdvancedDifficultyProgress {
  difficulty: AdvancedDifficulty;
  total: number;
  solved: number;
  percent: number;
}

export interface AdvancedPlatformProgress {
  platform: string;
  total: number;
  solved: number;
  percent: number;
}

export interface AdvancedActivityItem {
  id: string;
  type: 'attempt' | 'revision';
  problemId: string;
  problemTitle: string;
  label: string;
  timestamp: string;
}

export interface AdvancedProgressPatch {
  approach?: string;
  solution?: string;
  notes?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  timeSpentMinutes?: number | null;
  hintsUsed?: number;
  solvedIndependently?: boolean;
}

export interface AdvancedAttemptInput {
  outcome: AdvancedAttemptOutcome;
  approach: string;
  solution: string;
  notes: string;
  timeComplexity: string;
  spaceComplexity: string;
  timeSpentMinutes: number | null;
  hintsUsed: number;
  solvedIndependently: boolean;
}
