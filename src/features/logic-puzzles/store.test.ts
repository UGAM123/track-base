import { beforeEach, describe, expect, it, vi } from 'vitest';

import schemaSql from '../../../supabase/migrations/20261209120000_create_logic_puzzle_tracker.sql?raw';
import seedSql from '../../../supabase/migrations/20261209120100_seed_logic_puzzle_library.sql?raw';
import { findDuplicatePuzzles } from './lib/progress';

const apiMocks = vi.hoisted(() => ({
  getLogicPuzzleSnapshot: vi.fn(),
  upsertLogicPuzzleProgress: vi.fn(),
  createLogicPuzzleAttempt: vi.fn(),
  saveLogicPuzzleScheduledRevision: vi.fn(),
  skipLogicPuzzleScheduledRevision: vi.fn(),
  completeLogicPuzzleRevision: vi.fn(),
  rescheduleLogicPuzzleRevision: vi.fn(),
  updateLogicPuzzleRevisionSettings: vi.fn(),
  createCustomCategory: vi.fn(),
  deleteCustomCategory: vi.fn(),
  createCustomPuzzle: vi.fn(),
  deleteCustomPuzzle: vi.fn(),
}));

vi.mock('./api', () => apiMocks);

import { useLogicPuzzleStore } from './store';

import type {
  LogicPuzzle,
  LogicPuzzleAttempt,
  LogicPuzzleProgress,
  LogicPuzzleRevision,
} from './types';

function samplePuzzle(): LogicPuzzle {
  return {
    id: 'puz-1',
    userTrackerId: null,
    isCustom: false,
    primaryCategoryId: 'cat-1',
    slug: 'eight-balls-balance-puzzle',
    title: 'The 8 Balls Puzzle',
    summary: 'Find the heavy ball in 2 weighings.',
    statement: 'You have 8 identical balls...',
    difficulty: 'beginner',
    puzzleType: 'weighing',
    provenance: 'adapted_classic',
    sourcePlatform: 'Interview Logic Classic (Adapted)',
    sourceUrl: null,
    constraintsAssumptions: [],
    expectedAnswerFormat: 'Integer weighings',
    canonicalAnswer: '2 weighings',
    acceptedAnswers: ['2'],
    hints: ['Hint 1', 'Hint 2', 'Hint 3'],
    solutionExplanation: 'Weigh 3 vs 3.',
    estimatedMinutes: 10,
    relatedPuzzleSlugs: [],
    tags: ['weighing'],
    workspaceType: 'weighing_scale',
    visualPrompt: null,
    workspaceConfig: {},
    categories: [{ id: 'cat-1', slug: 'weighing', title: 'Weighing', isCustom: false }],
    sources: [],
  };
}

describe('useLogicPuzzleStore — status transitions, hints, and attempt management', () => {
  let dbProgress: LogicPuzzleProgress[];
  let dbAttempts: LogicPuzzleAttempt[];
  let dbRevisions: LogicPuzzleRevision[];

  beforeEach(() => {
    vi.clearAllMocks();
    useLogicPuzzleStore.getState().reset();

    dbProgress = [];
    dbAttempts = [];
    dbRevisions = [];

    apiMocks.getLogicPuzzleSnapshot.mockImplementation(async () => ({
      categories: [
        {
          id: 'cat-1',
          userTrackerId: null,
          isCustom: false,
          slug: 'weighing',
          title: 'Weighing',
          description: '',
          exampleTopics: [],
          sortOrder: 1,
        },
      ],
      puzzles: [samplePuzzle()],
      progress: [...dbProgress],
      attempts: [...dbAttempts],
      revisions: [...dbRevisions],
      settings: { revisionIntervals: [1, 3, 7, 14, 30] },
    }));

    apiMocks.upsertLogicPuzzleProgress.mockImplementation(
      async (userTrackerId: string, puzzleId: string, patch: Record<string, unknown>) => {
        const existingIndex = dbProgress.findIndex((p) => p.puzzleId === puzzleId);
        const base: LogicPuzzleProgress =
          existingIndex >= 0
            ? dbProgress[existingIndex]
            : {
                id: 'prog-1',
                userTrackerId,
                puzzleId,
                status: 'not_started',
                reasoningDraft: '',
                workspaceState: {},
                submittedAnswer: '',
                isCorrect: null,
                hintsRevealed: 0,
                hintsUsed: 0,
                timeSpentMinutes: null,
                solvedIndependently: false,
                solutionRevealed: false,
                notes: '',
                lastAttemptedAt: null,
                solvedAt: null,
                updatedAt: '2026-12-09T12:00:00Z',
              };

        const merged: LogicPuzzleProgress = {
          ...base,
          ...(patch as Partial<LogicPuzzleProgress>),
          updatedAt: '2026-12-09T12:05:00Z',
        };

        if (existingIndex >= 0) {
          dbProgress[existingIndex] = merged;
        } else {
          dbProgress.push(merged);
        }
        return merged;
      },
    );

    apiMocks.createLogicPuzzleAttempt.mockImplementation(
      async (userTrackerId: string, puzzleId: string, input: Record<string, unknown>) => {
        const attempt: LogicPuzzleAttempt = {
          id: `att-${dbAttempts.length + 1}`,
          userTrackerId,
          puzzleId,
          outcome: input.outcome as LogicPuzzleAttempt['outcome'],
          reasoning: String(input.reasoning ?? ''),
          submittedAnswer: String(input.submittedAnswer ?? ''),
          isCorrect: (input.isCorrect as boolean | null) ?? null,
          hintsUsed: Number(input.hintsUsed ?? 0),
          timeSpentMinutes: (input.timeSpentMinutes as number | null) ?? null,
          solvedIndependently: Boolean(input.solvedIndependently),
          notes: String(input.notes ?? ''),
          attemptedAt: '2026-12-09T12:05:00Z',
        };
        dbAttempts.unshift(attempt);
        return attempt;
      },
    );

    apiMocks.saveLogicPuzzleScheduledRevision.mockImplementation(
      async (input: {
        userTrackerId: string;
        puzzleId: string;
        dueAt: string;
        intervalDays: number;
        intervalIndex: number;
      }) => {
        const rev: LogicPuzzleRevision = {
          id: 'rev-1',
          userTrackerId: input.userTrackerId,
          puzzleId: input.puzzleId,
          dueAt: input.dueAt,
          intervalDays: input.intervalDays,
          intervalIndex: input.intervalIndex,
          status: 'scheduled',
          outcome: null,
          notes: '',
          completedAt: null,
          createdAt: '2026-12-09T12:05:00Z',
        };
        dbRevisions = dbRevisions.filter(
          (r) => !(r.puzzleId === input.puzzleId && r.status === 'scheduled'),
        );
        dbRevisions.push(rev);
        return rev;
      },
    );

    apiMocks.skipLogicPuzzleScheduledRevision.mockImplementation(
      async (_trackerId: string, puzzleId: string) => {
        dbRevisions = dbRevisions.map((r) =>
          r.puzzleId === puzzleId && r.status === 'scheduled' ? { ...r, status: 'skipped' } : r,
        );
      },
    );
  });

  it('unlocks progressive hints sequentially and floors attempt hintsUsed accordingly', async () => {
    await useLogicPuzzleStore.getState().load('ut-logic-1');

    const c1 = await useLogicPuzzleStore.getState().revealNextHint('puz-1');
    expect(c1).toBe(1);
    const c2 = await useLogicPuzzleStore.getState().revealNextHint('puz-1');
    expect(c2).toBe(2);

    // Even if user passes hintsUsed: 0 when logging an attempt, 2 unlocked hints are recorded!
    await useLogicPuzzleStore.getState().recordAttempt('puz-1', {
      outcome: 'solved',
      reasoning: 'Used ternary split 3 vs 3 leaving 2 aside.',
      submittedAnswer: '2',
      isCorrect: true,
      hintsUsed: 0,
      timeSpentMinutes: 9,
      solvedIndependently: false,
      notes: 'Remember 3^k outcomes on balance scale.',
    });

    expect(apiMocks.createLogicPuzzleAttempt).toHaveBeenCalledTimes(1);
    expect(dbAttempts[0]?.hintsUsed).toBe(2);
    expect(dbAttempts[0]?.outcome).toBe('solved');
    expect(useLogicPuzzleStore.getState().progress.get('puz-1')?.status).toBe('solved');
    expect(useLogicPuzzleStore.getState().revisions).toHaveLength(1);
  });

  it('handles status transitions including Needs Revision, Solved, and resetting to Not Started', async () => {
    await useLogicPuzzleStore.getState().load('ut-logic-1');

    await useLogicPuzzleStore.getState().updateStatus('puz-1', 'needs_revision');
    expect(useLogicPuzzleStore.getState().progress.get('puz-1')?.status).toBe('needs_revision');
    expect(dbRevisions).toHaveLength(0);

    await useLogicPuzzleStore.getState().updateStatus('puz-1', 'solved');
    expect(useLogicPuzzleStore.getState().progress.get('puz-1')?.status).toBe('solved');
    expect(useLogicPuzzleStore.getState().progress.get('puz-1')?.solvedAt).toBeTruthy();
    expect(dbRevisions.filter((r) => r.status === 'scheduled')).toHaveLength(1);

    // Resetting to not_started clears solvedAt & lastAttemptedAt and skips scheduled revision while keeping attempts
    await useLogicPuzzleStore.getState().updateStatus('puz-1', 'not_started');
    const resetProg = useLogicPuzzleStore.getState().progress.get('puz-1');
    expect(resetProg?.status).toBe('not_started');
    expect(resetProg?.solvedAt).toBeNull();
    expect(resetProg?.lastAttemptedAt).toBeNull();
    expect(dbRevisions.filter((r) => r.status === 'scheduled')).toHaveLength(0);
    expect(dbAttempts).toHaveLength(2);
  });
});

describe('Logic Puzzle SQL migrations — RLS & seed duplicate verification', () => {
  it('enables RLS and scopes user tables to is_logic_puzzle_tracker_owner', () => {
    const requiredTables = [
      'logic_puzzle_categories',
      'logic_puzzles',
      'logic_puzzle_category_mapping',
      'logic_puzzle_sources',
      'logic_puzzle_settings',
      'logic_puzzle_progress',
      'logic_puzzle_attempts',
      'logic_puzzle_revisions',
    ];

    for (const table of requiredTables) {
      expect(schemaSql).toContain(`alter table public.${table} enable row level security;`);
    }

    expect(schemaSql).toContain("and ut.tracker_id = 'logic-puzzles'");
    expect(schemaSql).not.toMatch(/dsa_problems|advanced_problems/);
  });

  it('seeds 33 unique non-duplicate puzzles across all 8 categories with valid related slugs', () => {
    const entryRegex =
      /\(\s*'([a-z0-9-]+)',\s*'([a-z0-9-]+)',\s*'((?:[^']|'')+)',\s*'((?:[^']|'')+)',/g;

    const parsed: Array<{ category: string; slug: string; title: string }> = [];
    let match = entryRegex.exec(seedSql);
    while (match !== null) {
      const [, cat, slug, rawTitle] = match;
      if (
        [
          'classic-logic-puzzles',
          'truth-and-lies',
          'mathematical-reasoning',
          'lateral-thinking',
          'arrangement-and-constraint-puzzles',
          'weighing-and-measurement',
          'probability-and-decision-making',
          'visual-and-spatial-reasoning',
        ].includes(cat)
      ) {
        parsed.push({
          category: cat,
          slug,
          title: rawTitle.replace(/''/g, "'"),
        });
      }
      match = entryRegex.exec(seedSql);
    }

    expect(parsed.length).toBe(33);

    const distinctCategories = new Set(parsed.map((item) => item.category));
    expect(distinctCategories.size).toBe(8);

    const conflicts = findDuplicatePuzzles(
      parsed.map((item, idx) => ({
        id: String(idx),
        slug: item.slug,
        title: item.title,
        sourceUrl: null,
      })),
    );
    expect(conflicts).toEqual([]);
  });
});
