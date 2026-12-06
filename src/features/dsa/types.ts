import type { Enums } from '@/services/supabase/database.types';

export type DsaDifficulty = Enums<'dsa_difficulty'>;
export type DsaProblemStatus = Enums<'dsa_problem_status'>;
export type DsaAttemptOutcome = Enums<'dsa_attempt_outcome'>;
export type DsaRevisionStatus = Enums<'dsa_revision_status'>;
export type DsaRevisionOutcome = Enums<'dsa_revision_outcome'>;

export interface DsaProblem {
  id: string;
  slug: string;
  title: string;
  platform: string;
  problemNumber: string | null;
  url: string | null;
  difficulty: DsaDifficulty;
}

export interface DsaTopicSummary {
  id: string;
  slug: string;
  title: string;
}

export interface DsaTopicProblem {
  problem: DsaProblem;
  sortOrder: number;
}

export interface DsaTopic extends DsaTopicSummary {
  phaseId: string;
  description: string;
  sortOrder: number;
  prerequisites: DsaTopicSummary[];
  problems: DsaTopicProblem[];
}

export interface DsaPhase {
  id: string;
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
  topics: DsaTopic[];
}

export interface DsaProgress {
  id: string | null;
  userTrackerId: string;
  problemId: string;
  status: DsaProblemStatus;
  notes: string;
  approach: string;
  timeComplexity: string;
  spaceComplexity: string;
  lastAttemptedAt: string | null;
  solvedAt: string | null;
  updatedAt: string | null;
}

export interface DsaAttempt {
  id: string;
  userTrackerId: string;
  problemId: string;
  outcome: DsaAttemptOutcome;
  notes: string;
  attemptedAt: string;
}

export interface DsaRevision {
  id: string;
  userTrackerId: string;
  problemId: string;
  dueAt: string;
  intervalDays: number;
  intervalIndex: number;
  status: DsaRevisionStatus;
  outcome: DsaRevisionOutcome | null;
  notes: string;
  completedAt: string | null;
  createdAt: string;
}

export interface DsaSettings {
  revisionIntervals: number[];
}

export interface DsaProblemView extends DsaProblem {
  topics: DsaTopicSummary[];
  progress: DsaProgress;
  nextRevision: DsaRevision | null;
  attemptCount: number;
}

export interface DsaTopicProgress {
  topic: DsaTopicSummary;
  total: number;
  solved: number;
  attempted: number;
  needsRevision: number;
  percent: number;
}

export interface DsaDifficultyProgress {
  difficulty: DsaDifficulty;
  total: number;
  solved: number;
  percent: number;
}

export interface DsaActivityItem {
  id: string;
  type: 'attempt' | 'revision';
  problemId: string;
  problemTitle: string;
  label: string;
  timestamp: string;
}

export interface DsaProgressPatch {
  notes?: string;
  approach?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
}
