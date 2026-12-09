import { describe, expect, it } from 'vitest';

import {
  getAttemptAnalytics,
  getConsistencyAnalytics,
  getRevisionAnalytics,
  getSolvedTrend,
  getWeakReasoningAreas,
} from './analytics';

import type {
  LogicPuzzleAttempt,
  LogicPuzzleCategoryProgress,
  LogicPuzzleRevision,
} from '../types';

describe('logic puzzle analytics', () => {
  const attempts: LogicPuzzleAttempt[] = [
    {
      id: 'a1',
      userTrackerId: 'ut-1',
      puzzleId: 'p1',
      outcome: 'solved',
      reasoning: 'Used ternary balance split.',
      submittedAnswer: '2 weighings',
      isCorrect: true,
      hintsUsed: 0,
      timeSpentMinutes: 10,
      solvedIndependently: true,
      notes: '',
      attemptedAt: '2026-12-08T14:00:00Z',
    },
    {
      id: 'a2',
      userTrackerId: 'ut-1',
      puzzleId: 'p2',
      outcome: 'needs_revision',
      reasoning: 'Tried 6 vs 6 first.',
      submittedAnswer: '',
      isCorrect: false,
      hintsUsed: 2,
      timeSpentMinutes: 20,
      solvedIndependently: false,
      notes: '',
      attemptedAt: '2026-12-09T14:00:00Z',
    },
    {
      id: 'a3',
      userTrackerId: 'ut-1',
      puzzleId: 'p2',
      outcome: 'solved',
      reasoning: 'Swapped 4 vs 4 then rotated 3 vs 3.',
      submittedAnswer: '4 vs 4',
      isCorrect: true,
      hintsUsed: 2,
      timeSpentMinutes: 30,
      solvedIndependently: false,
      notes: '',
      attemptedAt: '2026-12-09T15:00:00Z',
    },
  ];

  const revisions: LogicPuzzleRevision[] = [
    {
      id: 'r1',
      userTrackerId: 'ut-1',
      puzzleId: 'p1',
      dueAt: '2026-12-09T10:00:00Z',
      intervalDays: 1,
      intervalIndex: 0,
      status: 'completed',
      outcome: 'good',
      notes: '',
      completedAt: '2026-12-09T12:00:00Z',
      createdAt: '2026-12-08T14:00:00Z',
    },
    {
      id: 'r2',
      userTrackerId: 'ut-1',
      puzzleId: 'p2',
      dueAt: '2026-12-12T10:00:00Z',
      intervalDays: 3,
      intervalIndex: 1,
      status: 'scheduled',
      outcome: null,
      notes: '',
      completedAt: null,
      createdAt: '2026-12-09T15:00:00Z',
    },
  ];

  it('computes attempt metrics including independence, accuracy, hints, and time', () => {
    const stats = getAttemptAnalytics(attempts);

    expect(stats.total).toBe(3);
    expect(stats.solved).toBe(2);
    expect(stats.needsRevision).toBe(1);
    expect(stats.independentSolves).toBe(1);
    expect(stats.independentSolveRate).toBe(50);
    expect(stats.accuracyRate).toBe(67);
    expect(stats.totalMinutes).toBe(60);
    expect(stats.averageMinutes).toBe(20);
    expect(stats.totalHints).toBe(4);
  });

  it('computes revision follow-through and consecutive-day streaks', () => {
    const revStats = getRevisionAnalytics(revisions);
    expect(revStats).toEqual({
      scheduled: 1,
      completed: 1,
      skipped: 0,
      finished: 1,
      completionRate: 100,
    });

    const consistency = getConsistencyAnalytics(
      attempts,
      revisions,
      new Date('2026-12-09T18:00:00Z'),
    );
    expect(consistency.currentStreak).toBe(2);
    expect(consistency.longestStreak).toBe(2);
    expect(consistency.activeDays).toBe(2);
  });

  it('builds cumulative solved trend and orders weak reasoning categories first', () => {
    const trend = getSolvedTrend(attempts, {
      days: 3,
      now: new Date('2026-12-09T18:00:00Z'),
    });
    expect(trend).toHaveLength(3);
    expect(trend[trend.length - 1]?.cumulative).toBe(2);

    const catProgress: LogicPuzzleCategoryProgress[] = [
      {
        categoryId: 'c1',
        slug: 'classic',
        title: 'Classic',
        description: '',
        isCustom: false,
        total: 4,
        notStarted: 1,
        attempted: 0,
        solved: 3,
        needsRevision: 0,
        solvedPercent: 75,
        engagedPercent: 75,
      },
      {
        categoryId: 'c2',
        slug: 'probability',
        title: 'Probability',
        description: '',
        isCustom: false,
        total: 4,
        notStarted: 2,
        attempted: 0,
        solved: 0,
        needsRevision: 2,
        solvedPercent: 0,
        engagedPercent: 50,
      },
    ];

    const weak = getWeakReasoningAreas(catProgress, 2);
    expect(weak[0]?.categoryId).toBe('c2');
    expect(weak[1]?.categoryId).toBe('c1');
  });
});
