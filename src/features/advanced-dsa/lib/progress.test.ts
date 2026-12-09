import { describe, expect, it } from 'vitest';

import {
  buildProblemViews,
  calculateProgress,
  collectCategories,
  collectPlatforms,
  collectTechniques,
  completionPercent,
  getCategoryProgressList,
  getDifficultyProgress,
  getPlatformProgress,
  getRecentActivity,
} from './progress';

import type {
  AdvancedAttempt,
  AdvancedCategorySummary,
  AdvancedPhase,
  AdvancedProblem,
  AdvancedProgress,
  AdvancedRevision,
} from '../types';

const graphCategory: AdvancedCategorySummary = {
  id: 'cat-graph',
  slug: 'graph',
  title: 'Graphs',
};

const dpCategory: AdvancedCategorySummary = {
  id: 'cat-dp',
  slug: 'dp',
  title: 'Dynamic Programming',
};

function makeProblem(id: string, overrides: Partial<AdvancedProblem> = {}): AdvancedProblem {
  return {
    id,
    phaseId: 'phase-1',
    slug: id,
    title: `Problem ${id}`,
    platform: 'LeetCode',
    externalId: id,
    url: `https://leetcode.com/problems/${id}/`,
    platformDifficulty: 'Hard',
    internalDifficulty: 'advanced',
    description: '',
    techniques: ['BFS'],
    prerequisites: [],
    estimatedMinutes: 60,
    categories: [graphCategory],
    sources: [],
    ...overrides,
  };
}

function makePhase(problems: AdvancedProblem[]): AdvancedPhase {
  return {
    id: 'phase-1',
    slug: 'advanced-graphs',
    title: 'Advanced Graph Algorithms',
    description: '',
    sortOrder: 1,
    problems,
  };
}

function makeProgress(
  problemId: string,
  status: AdvancedProgress['status'],
  overrides: Partial<AdvancedProgress> = {},
): AdvancedProgress {
  return {
    id: `progress-${problemId}`,
    userTrackerId: 'tracker-1',
    problemId,
    status,
    approach: '',
    solution: '',
    notes: '',
    timeComplexity: '',
    spaceComplexity: '',
    timeSpentMinutes: null,
    hintsUsed: 0,
    solvedIndependently: false,
    lastAttemptedAt: null,
    solvedAt: null,
    updatedAt: null,
    ...overrides,
  };
}

const problemA = makeProblem('a');
const problemB = makeProblem('b', {
  internalDifficulty: 'very_advanced',
  categories: [dpCategory],
  techniques: ['Segment Tree'],
});
const problemC = makeProblem('c', {
  internalDifficulty: 'expert',
  platform: 'Codeforces',
  categories: [graphCategory, dpCategory],
  techniques: ['Flow'],
});

const roadmap = [makePhase([problemA, problemB, problemC])];

describe('advanced progress calculations', () => {
  it('counts each status and computes the solved percentage', () => {
    const progress = new Map<string, AdvancedProgress>([
      ['a', makeProgress('a', 'solved')],
      ['b', makeProgress('b', 'attempted')],
      ['c', makeProgress('c', 'needs_revision')],
    ]);

    expect(calculateProgress(['a', 'b', 'c', 'd'], progress)).toEqual({
      total: 4,
      solved: 1,
      attempted: 1,
      pending: 1,
      needsRevision: 1,
      solvedPercent: 25,
    });
    expect(completionPercent(0, 0)).toBe(0);
    expect(completionPercent(2, 3)).toBe(67);
  });

  it('aggregates multi-category progress without double counting problems', () => {
    const progress = new Map<string, AdvancedProgress>([
      ['a', makeProgress('a', 'solved')],
      ['c', makeProgress('c', 'attempted')],
    ]);

    const items = getCategoryProgressList(roadmap, progress);

    expect(items.map((item) => item.category.id)).toEqual(['cat-dp', 'cat-graph']);

    const graph = items.find((item) => item.category.id === 'cat-graph');
    expect(graph).toMatchObject({ total: 2, solved: 1, attempted: 1, percent: 50 });

    const dp = items.find((item) => item.category.id === 'cat-dp');
    expect(dp).toMatchObject({ total: 2, solved: 0, attempted: 1, percent: 0 });
  });

  it('groups solved counts by internal difficulty', () => {
    const progress = new Map<string, AdvancedProgress>([
      ['a', makeProgress('a', 'solved')],
      ['b', makeProgress('b', 'solved')],
    ]);

    expect(getDifficultyProgress([problemA, problemB, problemC], progress)).toEqual([
      { difficulty: 'advanced', total: 1, solved: 1, percent: 100 },
      { difficulty: 'very_advanced', total: 1, solved: 1, percent: 100 },
      { difficulty: 'expert', total: 1, solved: 0, percent: 0 },
    ]);
  });

  it('groups solved counts by platform', () => {
    const progress = new Map<string, AdvancedProgress>([['c', makeProgress('c', 'solved')]]);

    expect(getPlatformProgress([problemA, problemB, problemC], progress)).toEqual([
      { platform: 'Codeforces', total: 1, solved: 1, percent: 100 },
      { platform: 'LeetCode', total: 2, solved: 0, percent: 0 },
    ]);
  });

  it('builds problem views with the next revision and attempt count', () => {
    const later: AdvancedRevision = {
      id: 'later',
      userTrackerId: 'tracker-1',
      problemId: 'b',
      dueAt: '2026-12-20T10:00:00.000Z',
      intervalDays: 14,
      intervalIndex: 3,
      status: 'scheduled',
      outcome: null,
      notes: '',
      completedAt: null,
      createdAt: '2026-12-01T10:00:00.000Z',
    };
    const sooner: AdvancedRevision = {
      ...later,
      id: 'sooner',
      dueAt: '2026-12-10T10:00:00.000Z',
      intervalDays: 7,
      intervalIndex: 2,
    };
    const attempts: AdvancedAttempt[] = [
      {
        id: 'attempt-1',
        userTrackerId: 'tracker-1',
        problemId: 'b',
        outcome: 'solved',
        approach: '',
        solution: '',
        notes: '',
        timeComplexity: '',
        spaceComplexity: '',
        timeSpentMinutes: null,
        hintsUsed: 0,
        solvedIndependently: true,
        attemptedAt: '2026-12-01T10:00:00.000Z',
      },
    ];
    const progress = new Map<string, AdvancedProgress>([['b', makeProgress('b', 'solved')]]);

    const views = buildProblemViews(roadmap, 'tracker-1', progress, [later, sooner], attempts);

    const viewB = views.find((view) => view.id === 'b');
    expect(viewB?.phaseTitle).toBe('Advanced Graph Algorithms');
    expect(viewB?.nextRevision?.id).toBe('sooner');
    expect(viewB?.attemptCount).toBe(1);
    expect(views.find((view) => view.id === 'a')?.progress.status).toBe('not_started');
  });

  it('merges attempts and completed revisions into recent activity', () => {
    const problems = new Map([
      ['a', problemA],
      ['b', problemB],
    ]);
    const attempts: AdvancedAttempt[] = [
      {
        id: 'attempt-1',
        userTrackerId: 'tracker-1',
        problemId: 'a',
        outcome: 'attempted',
        approach: '',
        solution: '',
        notes: '',
        timeComplexity: '',
        spaceComplexity: '',
        timeSpentMinutes: null,
        hintsUsed: 0,
        solvedIndependently: false,
        attemptedAt: '2026-12-02T10:00:00.000Z',
      },
    ];
    const revisions: AdvancedRevision[] = [
      {
        id: 'revision-1',
        userTrackerId: 'tracker-1',
        problemId: 'b',
        dueAt: '2026-12-03T10:00:00.000Z',
        intervalDays: 3,
        intervalIndex: 1,
        status: 'completed',
        outcome: 'good',
        notes: '',
        completedAt: '2026-12-03T11:00:00.000Z',
        createdAt: '2026-11-30T10:00:00.000Z',
      },
    ];

    expect(getRecentActivity(attempts, revisions, problems)).toEqual([
      expect.objectContaining({ id: 'revision-revision-1', problemId: 'b' }),
      expect.objectContaining({ id: 'attempt-attempt-1', problemId: 'a' }),
    ]);
  });
});

describe('advanced roadmap collectors', () => {
  it('collects unique categories, techniques, and platforms', () => {
    expect(collectCategories(roadmap).map((category) => category.id)).toEqual([
      'cat-dp',
      'cat-graph',
    ]);
    expect(collectTechniques(roadmap)).toEqual(['BFS', 'Flow', 'Segment Tree']);
    expect(collectPlatforms(roadmap)).toEqual(['Codeforces', 'LeetCode']);
  });
});
