import type {
  DsaAttemptOutcome,
  DsaDifficulty,
  DsaProblemStatus,
  DsaRevisionOutcome,
} from './types';

export const DSA_TRACKER_ID = 'dsa-learning';
export const DSA_TRACKER_ROUTE = '/trackers/dsa-learning';
export const DSA_TRACKER_NAME = 'DSA Learning Tracker';

export const DSA_SUMMARY = 'Build a structured practice system for data structures and algorithms.';

export const DSA_DESCRIPTION =
  'A guided roadmap, problem log, and spaced-repetition system for data structures and algorithms.';

export const DSA_FEATURES = [
  'Phase and topic roadmap with prerequisites',
  'Problem tracker with notes and attempt history',
  'Spaced-repetition revisions with configurable intervals',
  'Recharts analytics for solved trends, weak topics, and consistency',
  'Verified LeetCode import with manual fallback',
];

export const DSA_ROUTES = {
  overview: DSA_TRACKER_ROUTE,
  roadmap: `${DSA_TRACKER_ROUTE}/roadmap`,
  problems: `${DSA_TRACKER_ROUTE}/problems`,
  revisions: `${DSA_TRACKER_ROUTE}/revisions`,
  analytics: `${DSA_TRACKER_ROUTE}/analytics`,
  settings: `${DSA_TRACKER_ROUTE}/settings`,
} as const;

export const DSA_NAV_ITEMS = [
  { label: 'Overview', to: DSA_ROUTES.overview, end: true },
  { label: 'Roadmap', to: DSA_ROUTES.roadmap, end: false },
  { label: 'Problems', to: DSA_ROUTES.problems, end: false },
  { label: 'Revisions', to: DSA_ROUTES.revisions, end: false },
  { label: 'Analytics', to: DSA_ROUTES.analytics, end: false },
  { label: 'Settings', to: DSA_ROUTES.settings, end: false },
] as const;

export const DSA_STATUS_LABELS: Record<DsaProblemStatus, string> = {
  not_started: 'Not started',
  attempted: 'Attempted',
  solved: 'Solved',
  needs_revision: 'Needs revision',
};

export const DSA_STATUS_OPTIONS: DsaProblemStatus[] = [
  'not_started',
  'attempted',
  'solved',
  'needs_revision',
];

export const DSA_DIFFICULTY_LABELS: Record<DsaDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export const DSA_DIFFICULTIES: DsaDifficulty[] = ['easy', 'medium', 'hard'];

export const DSA_ATTEMPT_OUTCOME_LABELS: Record<DsaAttemptOutcome, string> = {
  attempted: 'Attempted',
  solved: 'Solved',
  needs_revision: 'Needs revision',
};

export const DSA_REVISION_OUTCOME_LABELS: Record<DsaRevisionOutcome, string> = {
  again: 'Again',
  hard: 'Hard',
  good: 'Good',
  easy: 'Easy',
};

export const DSA_REVISION_OUTCOMES: DsaRevisionOutcome[] = ['again', 'hard', 'good', 'easy'];
