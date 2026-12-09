import { describe, expect, it } from 'vitest';

import {
  DEFAULT_ATTEMPT_FILTERS,
  DEFAULT_PUZZLE_LIBRARY_FILTERS,
  filterAttempts,
  filterPuzzleViews,
} from './filters';
import { createDefaultPuzzleProgress } from './progress';

import type { LogicPuzzleAttempt, LogicPuzzleView } from '../types';

function makeView(overrides: Partial<LogicPuzzleView> & { id: string }): LogicPuzzleView {
  return {
    id: overrides.id,
    userTrackerId: null,
    isCustom: false,
    primaryCategoryId: overrides.primaryCategoryId ?? 'cat-truth',
    primaryCategoryTitle: overrides.primaryCategoryTitle ?? 'Truth and Lies',
    slug: overrides.id,
    title: overrides.title ?? 'Two Guards',
    summary: overrides.summary ?? 'Door riddle',
    statement: overrides.statement ?? 'One guard lies and one tells truth.',
    difficulty: overrides.difficulty ?? 'beginner',
    puzzleType: overrides.puzzleType ?? 'truth_table',
    provenance: overrides.provenance ?? 'adapted_classic',
    sourcePlatform: 'Classic',
    sourceUrl: null,
    constraintsAssumptions: [],
    expectedAnswerFormat: '',
    canonicalAnswer: '',
    acceptedAnswers: [],
    hints: [],
    solutionExplanation: '',
    estimatedMinutes: 10,
    relatedPuzzleSlugs: [],
    tags: overrides.tags ?? ['guards', 'negation'],
    workspaceType: 'truth_table',
    visualPrompt: null,
    workspaceConfig: {},
    categories: overrides.categories ?? [
      { id: 'cat-truth', slug: 'truth-and-lies', title: 'Truth and Lies', isCustom: false },
    ],
    sources: [],
    progress: {
      ...createDefaultPuzzleProgress('ut-1', overrides.id),
      ...(overrides.progress ?? {}),
    },
    nextRevision: null,
    attemptCount: 0,
  };
}

describe('logic puzzle library and attempt filters', () => {
  const views: LogicPuzzleView[] = [
    makeView({ id: 'v1', title: 'Two Guards', difficulty: 'beginner', puzzleType: 'truth_table' }),
    makeView({
      id: 'v2',
      title: 'Four Houses Grid',
      primaryCategoryId: 'cat-grid',
      primaryCategoryTitle: 'Arrangement',
      difficulty: 'advanced',
      puzzleType: 'arrangement_grid',
      provenance: 'independently_authored',
      tags: ['zebra-puzzle'],
      progress: { ...createDefaultPuzzleProgress('ut-1', 'v2'), status: 'solved' },
    }),
  ];

  it('filters puzzle views by category, difficulty, status, provenance, and search query', () => {
    expect(filterPuzzleViews(views, DEFAULT_PUZZLE_LIBRARY_FILTERS)).toHaveLength(2);
    expect(
      filterPuzzleViews(views, { ...DEFAULT_PUZZLE_LIBRARY_FILTERS, difficulty: 'advanced' }),
    ).toHaveLength(1);
    expect(
      filterPuzzleViews(views, { ...DEFAULT_PUZZLE_LIBRARY_FILTERS, status: 'solved' })[0]?.id,
    ).toBe('v2');
    expect(
      filterPuzzleViews(views, {
        ...DEFAULT_PUZZLE_LIBRARY_FILTERS,
        provenance: 'independently_authored',
      })[0]?.id,
    ).toBe('v2');
    expect(
      filterPuzzleViews(views, { ...DEFAULT_PUZZLE_LIBRARY_FILTERS, query: 'zebra' })[0]?.id,
    ).toBe('v2');
  });

  it('filters attempts by outcome, independence, correctness, and reasoning query', () => {
    const attempts: LogicPuzzleAttempt[] = [
      {
        id: 'a1',
        userTrackerId: 'ut-1',
        puzzleId: 'v1',
        outcome: 'solved',
        reasoning: 'Composed truth and lie functions.',
        submittedAnswer: 'Ask other guard',
        isCorrect: true,
        hintsUsed: 0,
        timeSpentMinutes: 8,
        solvedIndependently: true,
        notes: 'Double negation cancels.',
        attemptedAt: '2026-12-09T10:00:00Z',
      },
      {
        id: 'a2',
        userTrackerId: 'ut-1',
        puzzleId: 'v2',
        outcome: 'needs_revision',
        reasoning: 'Got stuck placing Ivory and Green houses.',
        submittedAnswer: 'House 3',
        isCorrect: false,
        hintsUsed: 2,
        timeSpentMinutes: 20,
        solvedIndependently: false,
        notes: 'Check adjacency first.',
        attemptedAt: '2026-12-09T11:00:00Z',
      },
    ];

    const puzzlesById = new Map(views.map((v) => [v.id, { title: v.title, tags: v.tags }]));

    expect(filterAttempts(attempts, puzzlesById, DEFAULT_ATTEMPT_FILTERS)).toHaveLength(2);
    expect(
      filterAttempts(attempts, puzzlesById, {
        ...DEFAULT_ATTEMPT_FILTERS,
        independence: 'independent',
      }),
    ).toHaveLength(1);
    expect(
      filterAttempts(attempts, puzzlesById, {
        ...DEFAULT_ATTEMPT_FILTERS,
        correctness: 'incorrect',
      })[0]?.id,
    ).toBe('a2');
    expect(
      filterAttempts(attempts, puzzlesById, {
        ...DEFAULT_ATTEMPT_FILTERS,
        query: 'ivory',
      })[0]?.id,
    ).toBe('a2');
  });
});
