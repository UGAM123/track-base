import { describe, expect, it } from 'vitest';

import {
  buildPuzzleViews,
  calculatePuzzleProgress,
  createDefaultPuzzleProgress,
  findDuplicatePuzzles,
  getCategoryProgressList,
  getDifficultyProgressList,
  getPuzzlesNeedingRevision,
  getRecommendedNextPuzzles,
  slugifyTitle,
} from './progress';

import type { LogicPuzzle, LogicPuzzleCategory, LogicPuzzleProgress } from '../types';

function makeCategory(
  overrides: Partial<LogicPuzzleCategory> & { id: string },
): LogicPuzzleCategory {
  return {
    id: overrides.id,
    userTrackerId: null,
    isCustom: false,
    slug: overrides.slug ?? overrides.id,
    title: overrides.title ?? overrides.id,
    description: overrides.description ?? '',
    exampleTopics: [],
    sortOrder: overrides.sortOrder ?? 1,
  };
}

function makePuzzle(overrides: Partial<LogicPuzzle> & { id: string }): LogicPuzzle {
  const catId = overrides.primaryCategoryId ?? 'cat-classic';
  return {
    id: overrides.id,
    userTrackerId: null,
    isCustom: false,
    primaryCategoryId: catId,
    slug: overrides.slug ?? overrides.id,
    title: overrides.title ?? `Puzzle ${overrides.id}`,
    summary: '',
    statement: 'Statement',
    difficulty: overrides.difficulty ?? 'beginner',
    puzzleType: 'deduction',
    provenance: 'adapted_classic',
    sourcePlatform: 'Classic',
    sourceUrl: overrides.sourceUrl ?? null,
    constraintsAssumptions: [],
    expectedAnswerFormat: '',
    canonicalAnswer: '',
    acceptedAnswers: [],
    hints: ['H1', 'H2'],
    solutionExplanation: '',
    estimatedMinutes: 15,
    relatedPuzzleSlugs: [],
    tags: [],
    workspaceType: 'none',
    visualPrompt: null,
    workspaceConfig: {},
    categories: overrides.categories ?? [{ id: catId, slug: catId, title: catId, isCustom: false }],
    sources: [],
  };
}

function makeProgress(
  puzzleId: string,
  status: LogicPuzzleProgress['status'],
  lastAttemptedAt: string | null = '2026-12-09T10:00:00Z',
): LogicPuzzleProgress {
  return {
    ...createDefaultPuzzleProgress('ut-1', puzzleId),
    status,
    lastAttemptedAt: status === 'not_started' ? null : lastAttemptedAt,
    solvedAt: status === 'solved' ? lastAttemptedAt : null,
  };
}

describe('logic puzzle progress calculations', () => {
  const categories = [
    makeCategory({ id: 'cat-1', title: 'Classic Logic', sortOrder: 1 }),
    makeCategory({ id: 'cat-2', title: 'Weighing', sortOrder: 2 }),
  ];

  const puzzles = [
    makePuzzle({
      id: 'p1',
      title: 'Three Switches',
      primaryCategoryId: 'cat-1',
      difficulty: 'beginner',
    }),
    makePuzzle({
      id: 'p2',
      title: 'Eight Balls',
      primaryCategoryId: 'cat-2',
      difficulty: 'beginner',
      categories: [
        { id: 'cat-2', slug: 'cat-2', title: 'Weighing', isCustom: false },
        { id: 'cat-1', slug: 'cat-1', title: 'Classic Logic', isCustom: false },
      ],
    }),
    makePuzzle({
      id: 'p3',
      title: 'Twelve Coins',
      primaryCategoryId: 'cat-2',
      difficulty: 'expert',
    }),
    makePuzzle({
      id: 'p4',
      title: 'Bridge and Torch',
      primaryCategoryId: 'cat-1',
      difficulty: 'intermediate',
    }),
  ];

  const progressMap = new Map<string, LogicPuzzleProgress>([
    ['p1', makeProgress('p1', 'solved')],
    ['p2', makeProgress('p2', 'needs_revision', '2026-12-09T11:00:00Z')],
    ['p3', makeProgress('p3', 'attempted', '2026-12-09T09:00:00Z')],
  ]);

  it('calculates overall totals and percentages accurately', () => {
    const totals = calculatePuzzleProgress(
      puzzles.map((p) => p.id),
      progressMap,
    );

    expect(totals).toEqual({
      total: 4,
      notStarted: 1,
      attempted: 1,
      solved: 1,
      needsRevision: 1,
      solvedPercent: 25,
      engagedPercent: 75,
    });
  });

  it('computes category progress including multi-category puzzles without double counting', () => {
    const byCat = getCategoryProgressList(categories, puzzles, progressMap);

    expect(byCat).toHaveLength(2);
    // cat-1 has p1 (solved), p2 (needs_revision), p4 (not_started) -> 1/3 = 33%
    expect(byCat[0]?.total).toBe(3);
    expect(byCat[0]?.solved).toBe(1);
    expect(byCat[0]?.solvedPercent).toBe(33);

    // cat-2 has p2 (needs_revision), p3 (attempted) -> 0/2 = 0%
    expect(byCat[1]?.total).toBe(2);
    expect(byCat[1]?.solved).toBe(0);
    expect(byCat[1]?.needsRevision).toBe(1);
  });

  it('computes difficulty progress across all four difficulty levels', () => {
    const byDiff = getDifficultyProgressList(puzzles, progressMap);
    expect(byDiff.map((d) => d.difficulty)).toEqual([
      'beginner',
      'intermediate',
      'advanced',
      'expert',
    ]);
    expect(byDiff[0]?.total).toBe(2);
    expect(byDiff[0]?.solved).toBe(1);
    expect(byDiff[3]?.attempted).toBe(1);
  });

  it('prioritizes needs_revision, then attempted, then weaker-category not_started in recommendations', () => {
    const views = buildPuzzleViews(categories, puzzles, 'ut-1', progressMap, [], []);
    const catProgress = getCategoryProgressList(categories, puzzles, progressMap);

    const recommended = getRecommendedNextPuzzles(views, catProgress, 3);
    expect(recommended.map((item) => item.id)).toEqual(['p2', 'p3', 'p4']);

    const revisionList = getPuzzlesNeedingRevision(views);
    expect(revisionList.map((item) => item.id)).toEqual(['p2']);
  });

  it('detects duplicate slugs, normalized titles, and URLs', () => {
    const dupes = findDuplicatePuzzles([
      { id: '1', slug: 'eight-balls', title: 'The 8 Balls Puzzle', sourceUrl: null },
      { id: '2', slug: '8-balls-copy', title: '8 Balls', sourceUrl: null },
      { id: '3', slug: 'eight-balls', title: 'Unique Title', sourceUrl: 'https://example.com/p/' },
      { id: '4', slug: 'another', title: 'Another One', sourceUrl: 'https://example.com/p' },
    ]);

    expect(dupes.map((d) => d.reason)).toEqual(['title', 'slug', 'source_url']);
    expect(slugifyTitle("Cheryl's Birthday (Logic)!")).toBe('cheryl-s-birthday-logic');
  });
});
