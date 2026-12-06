import { describe, expect, it } from 'vitest';

import {
  buildProblemViews,
  calculateProgress,
  completionPercent,
  getDifficultyProgress,
  getRecentActivity,
  getTopicProgress,
} from './progress';

import type { DsaAttempt, DsaPhase, DsaProblem, DsaProgress, DsaRevision } from '../types';

function makeProgress(
  problemId: string,
  status: DsaProgress['status'],
  overrides: Partial<DsaProgress> = {},
): DsaProgress {
  return {
    id: `progress-${problemId}`,
    userTrackerId: 'tracker-1',
    problemId,
    status,
    notes: '',
    approach: '',
    timeComplexity: '',
    spaceComplexity: '',
    lastAttemptedAt: null,
    solvedAt: null,
    updatedAt: null,
    ...overrides,
  };
}

function makeProblem(id: string, difficulty: DsaProblem['difficulty']): DsaProblem {
  return {
    id,
    slug: id,
    title: `Problem ${id}`,
    platform: 'LeetCode',
    problemNumber: id,
    url: `https://leetcode.com/problems/${id}/`,
    difficulty,
  };
}

const problemA = makeProblem('a', 'easy');
const problemB = makeProblem('b', 'medium');
const problemC = makeProblem('c', 'hard');

const roadmap: DsaPhase[] = [
  {
    id: 'phase-1',
    slug: 'foundations',
    title: 'Foundations',
    description: '',
    sortOrder: 1,
    topics: [
      {
        id: 'topic-1',
        phaseId: 'phase-1',
        slug: 'arrays',
        title: 'Arrays',
        description: '',
        sortOrder: 1,
        prerequisites: [],
        problems: [
          { problem: problemA, sortOrder: 1 },
          { problem: problemB, sortOrder: 2 },
        ],
      },
      {
        id: 'topic-2',
        phaseId: 'phase-1',
        slug: 'hashing',
        title: 'Hashing',
        description: '',
        sortOrder: 2,
        prerequisites: [],
        problems: [
          { problem: problemB, sortOrder: 1 },
          { problem: problemC, sortOrder: 2 },
        ],
      },
    ],
  },
];

describe('progress calculations', () => {
  it('counts each status and computes the solved percentage', () => {
    const progress = new Map<string, DsaProgress>([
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

  it('calculates topic progress from ordered topic problems', () => {
    const progress = new Map<string, DsaProgress>([
      ['a', makeProgress('a', 'solved')],
      ['b', makeProgress('b', 'attempted')],
    ]);

    const result = getTopicProgress(roadmap[0].topics[0], progress);

    expect(result.total).toBe(2);
    expect(result.solved).toBe(1);
    expect(result.attempted).toBe(1);
    expect(result.percent).toBe(50);
  });

  it('groups solved counts by difficulty', () => {
    const progress = new Map<string, DsaProgress>([
      ['a', makeProgress('a', 'solved')],
      ['b', makeProgress('b', 'solved')],
    ]);

    expect(getDifficultyProgress([problemA, problemB, problemC], progress)).toEqual([
      { difficulty: 'easy', total: 1, solved: 1, percent: 100 },
      { difficulty: 'medium', total: 1, solved: 1, percent: 100 },
      { difficulty: 'hard', total: 1, solved: 0, percent: 0 },
    ]);
  });

  it('builds problem views with deduplicated topics and the next revision', () => {
    const later: DsaRevision = {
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
    const sooner: DsaRevision = {
      ...later,
      id: 'sooner',
      dueAt: '2026-12-10T10:00:00.000Z',
      intervalDays: 7,
      intervalIndex: 2,
    };
    const attempts: DsaAttempt[] = [
      {
        id: 'attempt-1',
        userTrackerId: 'tracker-1',
        problemId: 'b',
        outcome: 'solved',
        notes: '',
        attemptedAt: '2026-12-01T10:00:00.000Z',
      },
    ];
    const progress = new Map<string, DsaProgress>([['b', makeProgress('b', 'solved')]]);

    const views = buildProblemViews(roadmap, 'tracker-1', progress, [later, sooner], attempts);
    const viewB = views.find((view) => view.id === 'b');

    expect(viewB?.topics.map((topic) => topic.id)).toEqual(['topic-1', 'topic-2']);
    expect(viewB?.nextRevision?.id).toBe('sooner');
    expect(viewB?.attemptCount).toBe(1);
    expect(views.find((view) => view.id === 'a')?.progress.status).toBe('not_started');
  });

  it('merges attempts and completed revisions into recent activity', () => {
    const problems = new Map([
      ['a', problemA],
      ['b', problemB],
    ]);
    const attempts: DsaAttempt[] = [
      {
        id: 'attempt-1',
        userTrackerId: 'tracker-1',
        problemId: 'a',
        outcome: 'attempted',
        notes: '',
        attemptedAt: '2026-12-02T10:00:00.000Z',
      },
    ];
    const revisions: DsaRevision[] = [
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
