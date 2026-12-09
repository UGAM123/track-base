import type {
  AdvancedAttemptOutcome,
  AdvancedDifficulty,
  AdvancedProblemStatus,
  AdvancedRevisionOutcome,
} from './types';

export const ADVANCED_DSA_TRACKER_ID = 'advanced-dsa';
export const ADVANCED_DSA_TRACKER_ROUTE = '/trackers/advanced-dsa';
export const ADVANCED_DSA_TRACKER_NAME = 'Advanced DSA Tracker';

export const ADVANCED_DSA_SUMMARY =
  'Push beyond the fundamentals with advanced graph, flow, DP, data structure, tree, string, and geometry work.';

export const ADVANCED_DSA_DESCRIPTION =
  'A second, independent roadmap for advanced algorithms: curated phases, rich attempt notes, and spaced repetition.';

export const ADVANCED_DSA_FEATURES = [
  'Seven advanced phases with a curated, duplicate-checked problem library',
  'Multi-category problem tagging with technique and prerequisite metadata',
  'Immutable attempts with approach, solution, complexity, hints, and independence',
  'Spaced-repetition revisions with configurable intervals',
  'Progress analytics by category, internal difficulty, and platform',
  'Verified LeetCode sync for LeetCode roadmap problems plus CSES, Codeforces, and AtCoder references',
];

export const ADVANCED_ROUTES = {
  overview: ADVANCED_DSA_TRACKER_ROUTE,
  roadmap: `${ADVANCED_DSA_TRACKER_ROUTE}/roadmap`,
  problems: `${ADVANCED_DSA_TRACKER_ROUTE}/problems`,
  revisions: `${ADVANCED_DSA_TRACKER_ROUTE}/revisions`,
  progress: `${ADVANCED_DSA_TRACKER_ROUTE}/progress`,
  settings: `${ADVANCED_DSA_TRACKER_ROUTE}/settings`,
} as const;

export const ADVANCED_NAV_ITEMS = [
  { label: 'Overview', to: ADVANCED_ROUTES.overview, end: true },
  { label: 'Roadmap', to: ADVANCED_ROUTES.roadmap, end: false },
  { label: 'Problems', to: ADVANCED_ROUTES.problems, end: false },
  { label: 'Revisions', to: ADVANCED_ROUTES.revisions, end: false },
  { label: 'Progress', to: ADVANCED_ROUTES.progress, end: false },
  { label: 'Settings', to: ADVANCED_ROUTES.settings, end: false },
] as const;

export const ADVANCED_STATUS_LABELS: Record<AdvancedProblemStatus, string> = {
  not_started: 'Not started',
  attempted: 'Attempted',
  solved: 'Solved',
  needs_revision: 'Needs revision',
};

export const ADVANCED_STATUS_OPTIONS: AdvancedProblemStatus[] = [
  'not_started',
  'attempted',
  'solved',
  'needs_revision',
];

export const ADVANCED_DIFFICULTY_LABELS: Record<AdvancedDifficulty, string> = {
  advanced: 'Advanced',
  very_advanced: 'Very Advanced',
  expert: 'Expert',
};

export const ADVANCED_DIFFICULTIES: AdvancedDifficulty[] = ['advanced', 'very_advanced', 'expert'];

export const ADVANCED_ATTEMPT_OUTCOME_LABELS: Record<AdvancedAttemptOutcome, string> = {
  attempted: 'Attempted',
  solved: 'Solved',
  needs_revision: 'Needs revision',
};

export const ADVANCED_ATTEMPT_OUTCOMES: AdvancedAttemptOutcome[] = [
  'attempted',
  'solved',
  'needs_revision',
];

export const ADVANCED_REVISION_OUTCOME_LABELS: Record<AdvancedRevisionOutcome, string> = {
  again: 'Again',
  hard: 'Hard',
  good: 'Good',
  easy: 'Easy',
};

export const ADVANCED_REVISION_OUTCOMES: AdvancedRevisionOutcome[] = [
  'again',
  'hard',
  'good',
  'easy',
];
