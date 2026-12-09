import type {
  ExternalPuzzlePlatformInfo,
  LogicPuzzleAttemptOutcome,
  LogicPuzzleDifficulty,
  LogicPuzzleProvenance,
  LogicPuzzleRevisionOutcome,
  LogicPuzzleStatus,
  LogicPuzzleWorkspaceType,
} from './types';

export const LOGIC_PUZZLE_TRACKER_ID = 'logic-puzzles';
export const LOGIC_PUZZLE_TRACKER_ROUTE = '/trackers/logic-puzzles';
export const LOGIC_PUZZLE_TRACKER_NAME = 'Logic Puzzle Tracker';

export const LOGIC_PUZZLE_SUMMARY =
  'Practice deduction, lateral thinking, weighing, constraint grids, and probabilistic reasoning with full reasoning logs.';

export const LOGIC_PUZZLE_DESCRIPTION =
  'A dedicated logical reasoning workspace: solve curated and custom puzzles, record your deduction process before checking answers, unlock progressive hints, and revisit tough problems.';

export const LOGIC_PUZZLE_FEATURES = [
  'Eight configurable reasoning categories plus user-defined custom categories',
  'Curated non-coding puzzle collection spanning Beginner through Expert deduction',
  'Progressive multi-level hints and gated solutions so answers are never spoiled early',
  'Interactive scratchpads for truth tables, logic grids, balance scales, water jugs, and crossings',
  'Immutable reasoning attempt history tracking final answers, correctness, time, and independence',
  'Dedicated revision workflow combining Needs Revision retries with spaced repetition',
];

export const LOGIC_PUZZLE_ROUTES = {
  overview: LOGIC_PUZZLE_TRACKER_ROUTE,
  puzzles: `${LOGIC_PUZZLE_TRACKER_ROUTE}/puzzles`,
  categories: `${LOGIC_PUZZLE_TRACKER_ROUTE}/categories`,
  attempts: `${LOGIC_PUZZLE_TRACKER_ROUTE}/attempts`,
  revisions: `${LOGIC_PUZZLE_TRACKER_ROUTE}/revisions`,
  progress: `${LOGIC_PUZZLE_TRACKER_ROUTE}/progress`,
} as const;

export const LOGIC_PUZZLE_NAV_ITEMS = [
  { label: 'Overview', to: LOGIC_PUZZLE_ROUTES.overview, end: true },
  { label: 'Puzzle Library', to: LOGIC_PUZZLE_ROUTES.puzzles, end: false },
  { label: 'Categories', to: LOGIC_PUZZLE_ROUTES.categories, end: false },
  { label: 'My Attempts', to: LOGIC_PUZZLE_ROUTES.attempts, end: false },
  { label: 'Revisions', to: LOGIC_PUZZLE_ROUTES.revisions, end: false },
  { label: 'Progress', to: LOGIC_PUZZLE_ROUTES.progress, end: false },
] as const;

export const LOGIC_PUZZLE_STATUS_LABELS: Record<LogicPuzzleStatus, string> = {
  not_started: 'Not Started',
  attempted: 'Attempted',
  solved: 'Solved',
  needs_revision: 'Needs Revision',
};

export const LOGIC_PUZZLE_STATUS_OPTIONS: LogicPuzzleStatus[] = [
  'not_started',
  'attempted',
  'solved',
  'needs_revision',
];

export const LOGIC_PUZZLE_DIFFICULTY_LABELS: Record<LogicPuzzleDifficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  expert: 'Expert',
};

export const LOGIC_PUZZLE_DIFFICULTIES: LogicPuzzleDifficulty[] = [
  'beginner',
  'intermediate',
  'advanced',
  'expert',
];

export const LOGIC_PUZZLE_ATTEMPT_OUTCOME_LABELS: Record<LogicPuzzleAttemptOutcome, string> = {
  attempted: 'Attempted',
  solved: 'Solved',
  needs_revision: 'Needs Revision',
};

export const LOGIC_PUZZLE_ATTEMPT_OUTCOMES: LogicPuzzleAttemptOutcome[] = [
  'attempted',
  'solved',
  'needs_revision',
];

export const LOGIC_PUZZLE_REVISION_OUTCOME_LABELS: Record<LogicPuzzleRevisionOutcome, string> = {
  again: 'Again',
  hard: 'Hard',
  good: 'Good',
  easy: 'Easy',
};

export const LOGIC_PUZZLE_REVISION_OUTCOMES: LogicPuzzleRevisionOutcome[] = [
  'again',
  'hard',
  'good',
  'easy',
];

export const LOGIC_PUZZLE_PROVENANCE_LABELS: Record<LogicPuzzleProvenance, string> = {
  original: 'Original Puzzle',
  independently_authored: 'Independently Authored',
  adapted_classic: 'Adapted Classic',
  external_reference: 'External Reference',
};

export const LOGIC_PUZZLE_PROVENANCE_OPTIONS: LogicPuzzleProvenance[] = [
  'independently_authored',
  'adapted_classic',
  'original',
  'external_reference',
];

export const LOGIC_PUZZLE_TYPE_LABELS: Record<string, string> = {
  deduction: 'Deductive Reasoning',
  truth_table: 'Truth & Lies',
  mathematical_constraint: 'Mathematical Constraint',
  number_sequence: 'Number & Sequence',
  lateral_thinking: 'Lateral Thinking',
  arrangement_grid: 'Arrangement & Constraint Grid',
  optimization: 'Strategy & Optimization',
  weighing: 'Balance & Weighing',
  water_jug: 'Container Measurement',
  probability: 'Probability & Decision',
  spatial: 'Visual & Spatial',
  river_crossing: 'River Crossing',
};

export const LOGIC_PUZZLE_WORKSPACE_LABELS: Record<LogicPuzzleWorkspaceType, string> = {
  none: 'Standard Reasoning Notes',
  truth_table: 'Interactive Truth Table',
  deduction_grid: 'Constraint Elimination Grid',
  weighing_scale: 'Balance Weighing Planner',
  water_jugs: 'Water Jug Simulator',
  crossing_tracker: 'River / Bridge Crossing Scratchpad',
};

export const LOGIC_PUZZLE_WORKSPACE_OPTIONS: LogicPuzzleWorkspaceType[] = [
  'none',
  'truth_table',
  'deduction_grid',
  'weighing_scale',
  'water_jugs',
  'crossing_tracker',
];

/**
 * Vetted external puzzle platforms evaluated for public access, linking,
 * official API availability, and content licensing. TrackBase never scrapes
 * third-party sites; users can link directly to external puzzles via custom
 * puzzle entries and track personal reasoning locally.
 */
export const EXTERNAL_PUZZLE_SOURCES: readonly ExternalPuzzlePlatformInfo[] = [
  {
    id: 'puzzling-se',
    name: 'Puzzling Stack Exchange',
    url: 'https://puzzling.stackexchange.com',
    focus: 'Community-authored logic riddles, knights-and-knaves, lateral thinking, and deduction.',
    supportsDirectLinking: true,
    publicProblemStatements: 'full',
    officialApiStatus: 'official_public_api',
    apiSummary:
      'Official read-only Stack Exchange REST API v2.3 supports fetching questions by tag or ID without scraping.',
    contentPolicySummary:
      'Licensed under CC BY-SA 4.0: reproduction requires explicit author attribution, direct hyperlink without nofollow, and ShareAlike terms.',
    recommendedWorkflow:
      'Link directly to individual question URLs in a Custom External Reference puzzle and record your private deduction in TrackBase.',
  },
  {
    id: 'project-euler',
    name: 'Project Euler',
    url: 'https://projecteuler.net/archives',
    focus: 'Mathematical reasoning, number theory invariants, and combinatorics problems.',
    supportsDirectLinking: true,
    publicProblemStatements: 'full',
    officialApiStatus: 'minimal_feed_only',
    apiSummary:
      'Exposes a lightweight minimal problem index (projecteuler.net/minimal=problems) with IDs and titles, but no full-statement REST API or public user-sync API.',
    contentPolicySummary:
      'Main problem statements are shared under non-commercial Creative Commons with attribution; publishing solutions to recent problems (#101+) is restricted.',
    recommendedWorkflow:
      'Link to https://projecteuler.net/problem=<id> for mathematical reasoning puzzles without copying solutions publicly.',
  },
  {
    id: 'simon-tatham-puzzles',
    name: "Simon Tatham's Portable Puzzle Collection",
    url: 'https://www.chiark.greenend.org.uk/~sgtatham/puzzles/',
    focus:
      '40+ parameterized grid, spatial, and constraint logic puzzles (Loopy, Keen, Towers, Solo, Signpost).',
    supportsDirectLinking: true,
    publicProblemStatements: 'full',
    officialApiStatus: 'none',
    apiSummary:
      'Client-side open-source puzzle generators with seedable permalink IDs; no user account or remote API needed.',
    contentPolicySummary:
      'Open source under the MIT License; direct links to specific puzzle types and seed strings are freely shareable.',
    recommendedWorkflow:
      'Paste a specific game URL or seed descriptor into a Custom Puzzle to log recurring grid/spatial practice.',
  },
  {
    id: 'brilliant',
    name: 'Brilliant',
    url: 'https://brilliant.org',
    focus:
      'Interactive courses on logic, knights and knaves, probability, and quantitative reasoning.',
    supportsDirectLinking: true,
    publicProblemStatements: 'partial',
    officialApiStatus: 'none',
    apiSummary:
      'No public developer API or official progress-export endpoint; most full problem sequences require a subscriber session.',
    contentPolicySummary:
      'Proprietary educational content under Brilliant Terms of Service; scraping or reproducing proprietary lesson text is prohibited.',
    recommendedWorkflow:
      'Store only a reference title and direct lesson URL in TrackBase while keeping your personal notes and takeaways private.',
  },
  {
    id: 'mathigon',
    name: 'Mathigon Puzzles',
    url: 'https://mathigon.org/puzzles',
    focus: 'Visual, geometric, and recreational mathematical logic challenges.',
    supportsDirectLinking: true,
    publicProblemStatements: 'full',
    officialApiStatus: 'none',
    apiSummary: 'Public web pages with stable direct URLs; no public third-party REST API.',
    contentPolicySummary:
      'Free for personal and educational use, but text and interactive assets are proprietary and cannot be republished.',
    recommendedWorkflow:
      'Use direct URL linking in custom external-reference entries and record your own independent proof in TrackBase.',
  },
];
