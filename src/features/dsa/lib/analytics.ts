import { startOfDay } from './revision-schedule';

import type { DsaAttempt, DsaRevision, DsaTopicProgress } from '../types';

export interface DsaAttemptStats {
  total: number;
  solved: number;
  attempted: number;
  needsRevision: number;
  successRate: number;
}

export interface DsaRevisionStats {
  completed: number;
  skipped: number;
  scheduled: number;
  finished: number;
  completionRate: number;
}

export interface DsaTimelinePoint {
  date: string;
  label: string;
  solved: number;
  cumulative: number;
}

export interface DsaActivityPoint {
  date: string;
  label: string;
  attempts: number;
  revisions: number;
  total: number;
}

export interface DsaConsistencyStats {
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}

export interface DsaWeakTopic {
  topicId: string;
  title: string;
  percent: number;
  total: number;
  solved: number;
  attempted: number;
  needsRevision: number;
}

const DAY_MS = 86_400_000;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toDayLabel(date: Date): string {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(date);
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildDayWindow(days: number, now: Date): Date[] {
  const safeDays = Math.max(1, Math.trunc(days));
  const today = startOfDay(now);
  const start = new Date(today.getTime() - (safeDays - 1) * DAY_MS);

  return Array.from({ length: safeDays }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function roundPercent(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }

  return Math.min(100, Math.round(value));
}

/** Attempt outcomes and the share of attempts that ended solved. */
export function getAttemptStats(attempts: DsaAttempt[]): DsaAttemptStats {
  let solved = 0;
  let attempted = 0;
  let needsRevision = 0;

  for (const attempt of attempts) {
    switch (attempt.outcome) {
      case 'solved':
        solved += 1;
        break;
      case 'attempted':
        attempted += 1;
        break;
      case 'needs_revision':
        needsRevision += 1;
        break;
    }
  }

  const total = attempts.length;

  return {
    total,
    solved,
    attempted,
    needsRevision,
    successRate: total > 0 ? roundPercent((solved / total) * 100) : 0,
  };
}

/**
 * Revision completion counts finished reviews only. A skipped review still
 * counts as a finished review that was not completed, which keeps the rate
 * honest instead of inflating it.
 */
export function getRevisionStats(revisions: DsaRevision[]): DsaRevisionStats {
  let completed = 0;
  let skipped = 0;
  let scheduled = 0;

  for (const revision of revisions) {
    if (revision.status === 'completed') {
      completed += 1;
    } else if (revision.status === 'skipped') {
      skipped += 1;
    } else {
      scheduled += 1;
    }
  }

  const finished = completed + skipped;

  return {
    completed,
    skipped,
    scheduled,
    finished,
    completionRate: finished > 0 ? roundPercent((completed / finished) * 100) : 0,
  };
}

interface TimelineOptions {
  days?: number;
  now?: Date;
}

/**
 * Cumulative problems solved per day. Each problem is counted on the day of its
 * first solved attempt. Problems solved before the visible window seed the
 * cumulative total so the line never restarts at zero.
 */
export function getSolvedTimeline(
  attempts: DsaAttempt[],
  { days = 30, now = new Date() }: TimelineOptions = {},
): DsaTimelinePoint[] {
  const firstSolvedByProblem = new Map<string, Date>();

  for (const attempt of attempts) {
    if (attempt.outcome !== 'solved') {
      continue;
    }

    const date = parseDate(attempt.attemptedAt);

    if (!date) {
      continue;
    }

    const current = firstSolvedByProblem.get(attempt.problemId);

    if (!current || date.getTime() < current.getTime()) {
      firstSolvedByProblem.set(attempt.problemId, date);
    }
  }

  const window = buildDayWindow(days, now);
  const windowStart = window[0].getTime();
  const solvedByDay = new Map<string, number>();
  let cumulative = 0;

  for (const date of firstSolvedByProblem.values()) {
    if (startOfDay(date).getTime() < windowStart) {
      cumulative += 1;
      continue;
    }

    const key = toDateKey(date);
    solvedByDay.set(key, (solvedByDay.get(key) ?? 0) + 1);
  }

  return window.map((date) => {
    const key = toDateKey(date);
    const solved = solvedByDay.get(key) ?? 0;
    cumulative += solved;

    return {
      date: key,
      label: toDayLabel(date),
      solved,
      cumulative,
    };
  });
}

/** Daily attempt and completed-revision counts for the recent activity chart. */
export function getActivityTrend(
  attempts: DsaAttempt[],
  revisions: DsaRevision[],
  { days = 14, now = new Date() }: TimelineOptions = {},
): DsaActivityPoint[] {
  const attemptsByDay = new Map<string, number>();
  const revisionsByDay = new Map<string, number>();

  for (const attempt of attempts) {
    const date = parseDate(attempt.attemptedAt);

    if (date) {
      const key = toDateKey(date);
      attemptsByDay.set(key, (attemptsByDay.get(key) ?? 0) + 1);
    }
  }

  for (const revision of revisions) {
    if (revision.status !== 'completed') {
      continue;
    }

    const date = parseDate(revision.completedAt);

    if (date) {
      const key = toDateKey(date);
      revisionsByDay.set(key, (revisionsByDay.get(key) ?? 0) + 1);
    }
  }

  return buildDayWindow(days, now).map((date) => {
    const key = toDateKey(date);
    const attemptCount = attemptsByDay.get(key) ?? 0;
    const revisionCount = revisionsByDay.get(key) ?? 0;

    return {
      date: key,
      label: toDayLabel(date),
      attempts: attemptCount,
      revisions: revisionCount,
      total: attemptCount + revisionCount,
    };
  });
}

function collectActiveDays(attempts: DsaAttempt[], revisions: DsaRevision[]): Set<string> {
  const days = new Set<string>();

  for (const attempt of attempts) {
    const date = parseDate(attempt.attemptedAt);

    if (date) {
      days.add(toDateKey(date));
    }
  }

  for (const revision of revisions) {
    if (revision.status !== 'completed') {
      continue;
    }

    const date = parseDate(revision.completedAt);

    if (date) {
      days.add(toDateKey(date));
    }
  }

  return days;
}

/**
 * Consistency across all recorded activity. The current streak survives until
 * the end of today, so an inactive morning does not reset yesterday's streak.
 */
export function getConsistencyStats(
  attempts: DsaAttempt[],
  revisions: DsaRevision[],
  now = new Date(),
): DsaConsistencyStats {
  const activeDays = collectActiveDays(attempts, revisions);

  if (activeDays.size === 0) {
    return {
      activeDays: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
    };
  }

  const sortedKeys = [...activeDays].sort();
  let longestStreak = 1;
  let runLength = 1;

  for (let index = 1; index < sortedKeys.length; index += 1) {
    const previous = new Date(`${sortedKeys[index - 1]}T00:00:00`);
    const current = new Date(`${sortedKeys[index]}T00:00:00`);
    const gap = Math.round((current.getTime() - previous.getTime()) / DAY_MS);

    if (gap === 1) {
      runLength += 1;
      longestStreak = Math.max(longestStreak, runLength);
    } else {
      runLength = 1;
    }
  }

  const today = startOfDay(now);
  let cursor = new Date(today);

  if (!activeDays.has(toDateKey(cursor))) {
    cursor = new Date(today.getTime() - DAY_MS);
  }

  let currentStreak = 0;

  while (activeDays.has(toDateKey(cursor))) {
    currentStreak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  return {
    activeDays: activeDays.size,
    currentStreak,
    longestStreak,
    lastActiveDate: sortedKeys[sortedKeys.length - 1],
  };
}

/**
 * Lowest-completion topics first. Topics that carry problems needing revision
 * rank slightly sooner when percentages tie, because they are active friction.
 */
export function getWeakTopics(topicProgress: DsaTopicProgress[], limit = 5): DsaWeakTopic[] {
  return topicProgress
    .filter((item) => item.total > 0)
    .sort(
      (a, b) =>
        a.percent - b.percent ||
        b.needsRevision - a.needsRevision ||
        b.attempted - a.attempted ||
        a.topic.title.localeCompare(b.topic.title),
    )
    .slice(0, Math.max(1, limit))
    .map((item) => ({
      topicId: item.topic.id,
      title: item.topic.title,
      percent: item.percent,
      total: item.total,
      solved: item.solved,
      attempted: item.attempted,
      needsRevision: item.needsRevision,
    }));
}
