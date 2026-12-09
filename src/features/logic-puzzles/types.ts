import type { Enums } from '@/services/supabase/database.types';

export type LogicPuzzleDifficulty = Enums<'logic_puzzle_difficulty'>;
export type LogicPuzzleStatus = Enums<'logic_puzzle_status'>;
export type LogicPuzzleAttemptOutcome = Enums<'logic_puzzle_attempt_outcome'>;
export type LogicPuzzleRevisionStatus = Enums<'logic_puzzle_revision_status'>;
export type LogicPuzzleRevisionOutcome = Enums<'logic_puzzle_revision_outcome'>;
export type LogicPuzzleProvenance = Enums<'logic_puzzle_provenance'>;
export type LogicPuzzleWorkspaceType = Enums<'logic_puzzle_workspace_type'>;

export interface LogicPuzzleCategorySummary {
  id: string;
  slug: string;
  title: string;
  isCustom: boolean;
}

export interface LogicPuzzleCategory extends LogicPuzzleCategorySummary {
  userTrackerId: string | null;
  description: string;
  exampleTopics: string[];
  sortOrder: number;
}

export interface LogicPuzzleCategoryInput {
  title: string;
  description: string;
  exampleTopics: string[];
}

export interface LogicPuzzleSource {
  id: string;
  sourceId: string;
  sourceLabel: string;
  provenance: LogicPuzzleProvenance;
  url: string | null;
  attributionNote: string;
  isPrimary: boolean;
}

export interface LogicPuzzle {
  id: string;
  userTrackerId: string | null;
  isCustom: boolean;
  primaryCategoryId: string;
  slug: string;
  title: string;
  summary: string;
  statement: string;
  difficulty: LogicPuzzleDifficulty;
  puzzleType: string;
  provenance: LogicPuzzleProvenance;
  sourcePlatform: string;
  sourceUrl: string | null;
  constraintsAssumptions: string[];
  expectedAnswerFormat: string;
  canonicalAnswer: string;
  acceptedAnswers: string[];
  hints: string[];
  solutionExplanation: string;
  estimatedMinutes: number | null;
  relatedPuzzleSlugs: string[];
  tags: string[];
  workspaceType: LogicPuzzleWorkspaceType;
  visualPrompt: string | null;
  workspaceConfig: Record<string, unknown>;
  categories: LogicPuzzleCategorySummary[];
  sources: LogicPuzzleSource[];
}

export interface LogicPuzzleCreateInput {
  title: string;
  summary: string;
  statement: string;
  primaryCategoryId: string;
  additionalCategoryIds?: string[];
  difficulty: LogicPuzzleDifficulty;
  puzzleType: string;
  provenance: LogicPuzzleProvenance;
  sourcePlatform: string;
  sourceUrl: string | null;
  constraintsAssumptions: string[];
  expectedAnswerFormat: string;
  canonicalAnswer: string;
  acceptedAnswers: string[];
  hints: string[];
  solutionExplanation: string;
  estimatedMinutes: number | null;
  tags: string[];
  workspaceType: LogicPuzzleWorkspaceType;
  visualPrompt: string | null;
}

export interface LogicPuzzleProgress {
  id: string | null;
  userTrackerId: string;
  puzzleId: string;
  status: LogicPuzzleStatus;
  reasoningDraft: string;
  workspaceState: Record<string, unknown>;
  submittedAnswer: string;
  isCorrect: boolean | null;
  hintsRevealed: number;
  hintsUsed: number;
  timeSpentMinutes: number | null;
  solvedIndependently: boolean;
  solutionRevealed: boolean;
  notes: string;
  lastAttemptedAt: string | null;
  solvedAt: string | null;
  updatedAt: string | null;
}

export interface LogicPuzzleProgressPatch {
  reasoningDraft?: string;
  workspaceState?: Record<string, unknown>;
  submittedAnswer?: string;
  isCorrect?: boolean | null;
  hintsRevealed?: number;
  hintsUsed?: number;
  timeSpentMinutes?: number | null;
  solvedIndependently?: boolean;
  solutionRevealed?: boolean;
  notes?: string;
}

export interface LogicPuzzleAttempt {
  id: string;
  userTrackerId: string;
  puzzleId: string;
  outcome: LogicPuzzleAttemptOutcome;
  reasoning: string;
  submittedAnswer: string;
  isCorrect: boolean | null;
  hintsUsed: number;
  timeSpentMinutes: number | null;
  solvedIndependently: boolean;
  notes: string;
  attemptedAt: string;
}

export interface LogicPuzzleAttemptInput {
  outcome: LogicPuzzleAttemptOutcome;
  reasoning: string;
  submittedAnswer: string;
  isCorrect: boolean | null;
  hintsUsed: number;
  timeSpentMinutes: number | null;
  solvedIndependently: boolean;
  notes: string;
}

export interface LogicPuzzleRevision {
  id: string;
  userTrackerId: string;
  puzzleId: string;
  dueAt: string;
  intervalDays: number;
  intervalIndex: number;
  status: LogicPuzzleRevisionStatus;
  outcome: LogicPuzzleRevisionOutcome | null;
  notes: string;
  completedAt: string | null;
  createdAt: string;
}

export interface LogicPuzzleSettings {
  revisionIntervals: number[];
}

export interface LogicPuzzleTotals {
  total: number;
  notStarted: number;
  attempted: number;
  solved: number;
  needsRevision: number;
  solvedPercent: number;
  engagedPercent: number;
}

export interface LogicPuzzleCategoryProgress extends LogicPuzzleTotals {
  categoryId: string;
  slug: string;
  title: string;
  description: string;
  isCustom: boolean;
}

export interface LogicPuzzleDifficultyProgress extends LogicPuzzleTotals {
  difficulty: LogicPuzzleDifficulty;
}

export interface LogicPuzzleView extends LogicPuzzle {
  primaryCategoryTitle: string;
  progress: LogicPuzzleProgress;
  nextRevision: LogicPuzzleRevision | null;
  attemptCount: number;
}

export interface ExternalPuzzlePlatformInfo {
  id: string;
  name: string;
  url: string;
  focus: string;
  supportsDirectLinking: boolean;
  publicProblemStatements: 'full' | 'partial';
  officialApiStatus: 'official_public_api' | 'minimal_feed_only' | 'none';
  apiSummary: string;
  contentPolicySummary: string;
  recommendedWorkflow: string;
}
