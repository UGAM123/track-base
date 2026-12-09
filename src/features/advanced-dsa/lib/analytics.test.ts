import { describe, expect, it } from 'vitest';

import {
  getActivityTrend,
  getAttemptStats,
  getConsistencyStats,
  getEffortStats,
  getRevisionStats,
  getSolvedTimeline,
  getWeakCategories,
  toDateKey,
} from './analytics';

import type { AdvancedAttempt, AdvancedCategoryProgress, AdvancedRevision } from '../types';

function iso(year: number, month: number, day: number, hour = 10): string {
  return new Date(year, month - 1, day, hour).toISOString();
}

function makeAttempt(
  id: string,
  problemId: string,
  outcome: AdvancedAttempt['outcome'],
  attemptedAt: string,
  overrides: Partial<AdvancedAttempt> = {},
): AdvancedAttempt {
  return {
    id,
    userTrackerId: 'tracker-1',
    problemId,
    outcome,
    approach: '',
    solution: '',
    notes: '',
    timeComplexity: '',
    spaceComplexity: '',
    timeSpentMinutes: null,
    hintsUsed: 0,
    solvedIndependently: false,
    attemptedAt,
    ...overrides,
  };
}

function makeRevision(
  id: string,
  status: AdvancedRevision['status'],
  completedAt: string | null,
  overrides: Partial<AdvancedRevision> = {},
): AdvancedRevision {
  return {
    id,
    userTrackerId: 'tracker-1',
    problemId: 'problem-1',
    dueAt: completedAt ?? iso(2026, 7, 1),
    intervalDays: 3,
    intervalIndex: 1,
    status,
    outcome: status === 'completed' ? 'good' : null,
    notes: '',
    completedAt,
    createdAt: iso(2026, 6, 28),
    ...overrides,
  };
}

function category(
  id: string,
  title: string,
  percent: number,
  overrides: Partial<AdvancedCategoryProgress> = {},
): AdvancedCategoryProgress {
  return {
    category: { id, slug: id, title },
    total: 10,
    solved: Math.round(percent / 10),
    attempted: 0,
    needsRevision: 0,
    percent,
    ...overrides,
  };
}

describe('advanced attempt analytics', () => {
  it('counts outcomes and computes a rounded success rate', () => {
    const attempts = [
      makeAttempt('1', 'a', 'solved', iso(2026, 7, 1)),
      makeAttempt('2', 'a', 'attempted', iso(2026, 7, 2)),
      makeAttempt('3', 'b', 'needs_revision', iso(2026, 7, 2)),
      makeAttempt('4', 'b', 'solved', iso(2026, 7, 3)),
      makeAttempt('5', 'c', 'solved', iso(2026, 7, 4)),
    ];

    expect(getAttemptStats(attempts)).toEqual({
      total: 5,
      solved: 3,
      attempted: 1,
      needsRevision: 1,
      successRate: 60,
    });
    expect(getAttemptStats([]).successRate).toBe(0);
  });

  it('computes revision completion from finished revisions only', () => {
    const revisions = [
      makeRevision('1', 'completed', iso(2026, 7, 2)),
      makeRevision('2', 'completed', iso(2026, 7, 3)),
      makeRevision('3', 'skipped', null),
      makeRevision('4', 'scheduled', null),
    ];

    expect(getRevisionStats(revisions)).toEqual({
      completed: 2,
      skipped: 1,
      scheduled: 1,
      finished: 3,
      completionRate: 67,
    });
  });

  it('sums timed attempts, independent solves, and hints', () => {
    const attempts = [
      makeAttempt('1', 'a', 'solved', iso(2026, 7, 1), {
        timeSpentMinutes: 45,
        hintsUsed: 1,
        solvedIndependently: true,
      }),
      makeAttempt('2', 'a', 'attempted', iso(2026, 7, 2), {
        timeSpentMinutes: 15,
        hintsUsed: 2,
      }),
      makeAttempt('3', 'b', 'solved', iso(2026, 7, 3), {
        solvedIndependently: false,
      }),
    ];

    expect(getEffortStats(attempts, [])).toEqual({
      minutes: 60,
      averageMinutes: 30,
      independentSolves: 1,
      totalHints: 3,
    });
  });
});

describe('advanced solved timeline', () => {
  it('counts the first solve per problem and seeds pre-window totals', () => {
    const now = new Date(2026, 6, 10, 12);
    const attempts = [
      makeAttempt('1', 'old', 'solved', iso(2026, 6, 1)),
      makeAttempt('2', 'a', 'solved', iso(2026, 6, 20)),
      makeAttempt('3', 'a', 'solved', iso(2026, 7, 8)),
      makeAttempt('4', 'b', 'solved', iso(2026, 7, 8)),
      makeAttempt('5', 'c', 'attempted', iso(2026, 7, 9)),
      makeAttempt('6', 'd', 'solved', iso(2026, 7, 9)),
    ];

    const points = getSolvedTimeline(attempts, { days: 5, now });

    expect(points).toHaveLength(5);
    expect(points[0].date).toBe(toDateKey(new Date(2026, 6, 6)));
    expect(points[0].cumulative).toBe(2);
    expect(points.find((point) => point.date === toDateKey(new Date(2026, 6, 8)))?.solved).toBe(1);
    expect(points.at(-1)?.cumulative).toBe(4);
  });
});

describe('advanced activity trends and consistency', () => {
  const now = new Date(2026, 6, 10, 12);

  it('builds zero-filled daily activity buckets', () => {
    const attempts = [
      makeAttempt('1', 'a', 'attempted', iso(2026, 7, 10)),
      makeAttempt('2', 'b', 'solved', iso(2026, 7, 9)),
    ];
    const revisions = [
      makeRevision('1', 'completed', iso(2026, 7, 9)),
      makeRevision('2', 'scheduled', null),
    ];

    const points = getActivityTrend(attempts, revisions, { days: 3, now });

    expect(points.map((point) => point.total)).toEqual([0, 2, 1]);
    expect(points[1]).toMatchObject({ attempts: 1, revisions: 1 });
    expect(points[2]).toMatchObject({ attempts: 1, revisions: 0 });
  });

  it('calculates active days and current/longest streaks', () => {
    const attempts = [
      makeAttempt('1', 'a', 'attempted', iso(2026, 7, 1)),
      makeAttempt('2', 'a', 'attempted', iso(2026, 7, 7)),
      makeAttempt('3', 'a', 'attempted', iso(2026, 7, 8)),
      makeAttempt('4', 'a', 'attempted', iso(2026, 7, 9)),
      makeAttempt('5', 'a', 'attempted', iso(2026, 7, 10)),
    ];

    const stats = getConsistencyStats(attempts, [], now);

    expect(stats.activeDays).toBe(5);
    expect(stats.currentStreak).toBe(4);
    expect(stats.longestStreak).toBe(4);
    expect(stats.lastActiveDate).toBe('2026-07-10');
  });

  it('keeps the current streak alive when today has no activity yet', () => {
    const attempts = [
      makeAttempt('1', 'a', 'attempted', iso(2026, 7, 8)),
      makeAttempt('2', 'a', 'attempted', iso(2026, 7, 9)),
    ];

    expect(getConsistencyStats(attempts, [], now).currentStreak).toBe(2);
    expect(getConsistencyStats([], [], now)).toEqual({
      activeDays: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
    });
  });
});

describe('advanced weak categories', () => {
  it('orders lowest completion first and breaks ties with revision pressure', () => {
    const categories = [
      category('graphs', 'Graphs', 80),
      category('dp', 'Dynamic Programming', 20),
      category('flow', 'Network Flow', 20, { needsRevision: 3 }),
      category('empty', 'Empty category', 0, { total: 0 }),
    ];

    const weak = getWeakCategories(categories, 2);

    expect(weak.map((item) => item.categoryId)).toEqual(['flow', 'dp']);
  });
});
