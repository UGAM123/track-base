import { toPercent } from './progress';

import type {
  LogicPuzzleAttempt,
  LogicPuzzleCategoryProgress,
  LogicPuzzleRevision,
} from '../types';

export interface LogicAttemptAnalytics {
  total: number;
  solved: number;
  attempted: number;
  needsRevision: number;
  solveRate: number;
  independentSolves: number;
  independentSolveRate: number;
  correctCount: number;
  evaluatedCount: number;
  accuracyRate: number;
  totalMinutes: number;
  averageMinutes: number;
  totalHints: number;
  averageHints: number;
}

export interface LogicRevisionAnalytics {
  scheduled: number;
  completed: number;
  skipped: number;
  finished: number;
  completionRate: number;
}

export interface LogicConsistencyAnalytics {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  lastActiveDate: string | null;
}

export interface LogicTimelinePoint {
  date: string;
  label: string;
  solved: number;
  cumulative: number;
}

export interface LogicActivityPoint {
  date: string;
  label: string;
  attempts: number;
  revisions: number;
  total: number;
}

export interface WeakReasoningCategory {
  categoryId: string;
  title: string;
  total: number;
  solved: number;
  needsRevision: number;
  percent: number;
}

function toLocalDayKey(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatDayLabel(dayKey: string): string {
  const date = new Date(`${dayKey}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return dayKey;
  }

  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(date);
}

function buildRecentDayKeys(days: number, now: Date): string[] {
  const keys: string[] = [];
  const pad = (n: number) => String(n).padStart(2, '0');

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    keys.push(`${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`);
  }

  return keys;
}

export function getAttemptAnalytics(attempts: LogicPuzzleAttempt[]): LogicAttemptAnalytics {
  let solved = 0;
  let attempted = 0;
  let needsRevision = 0;
  let independentSolves = 0;
  let correctCount = 0;
  let evaluatedCount = 0;
  let totalMinutes = 0;
  let timedAttempts = 0;
  let totalHints = 0;

  for (const attempt of attempts) {
    if (attempt.outcome === 'solved') {
      solved += 1;
      if (attempt.solvedIndependently) {
        independentSolves += 1;
      }
    } else if (attempt.outcome === 'needs_revision') {
      needsRevision += 1;
    } else {
      attempted += 1;
    }

    if (attempt.isCorrect !== null) {
      evaluatedCount += 1;
      if (attempt.isCorrect) {
        correctCount += 1;
      }
    }

    if (attempt.timeSpentMinutes !== null && attempt.timeSpentMinutes > 0) {
      totalMinutes += attempt.timeSpentMinutes;
      timedAttempts += 1;
    }

    totalHints += attempt.hintsUsed;
  }

  const total = attempts.length;

  return {
    total,
    solved,
    attempted,
    needsRevision,
    solveRate: toPercent(solved, total),
    independentSolves,
    independentSolveRate: toPercent(independentSolves, solved),
    correctCount,
    evaluatedCount,
    accuracyRate: toPercent(correctCount, evaluatedCount),
    totalMinutes,
    averageMinutes: timedAttempts > 0 ? Math.round(totalMinutes / timedAttempts) : 0,
    totalHints,
    averageHints: total > 0 ? Number((totalHints / total).toFixed(1)) : 0,
  };
}

export function getRevisionAnalytics(revisions: LogicPuzzleRevision[]): LogicRevisionAnalytics {
  let scheduled = 0;
  let completed = 0;
  let skipped = 0;

  for (const revision of revisions) {
    if (revision.status === 'scheduled') {
      scheduled += 1;
    } else if (revision.status === 'completed') {
      completed += 1;
    } else {
      skipped += 1;
    }
  }

  const finished = completed + skipped;

  return {
    scheduled,
    completed,
    skipped,
    finished,
    completionRate: toPercent(completed, finished),
  };
}

export function getConsistencyAnalytics(
  attempts: LogicPuzzleAttempt[],
  revisions: LogicPuzzleRevision[],
  now = new Date(),
): LogicConsistencyAnalytics {
  const activeDaySet = new Set<string>();

  for (const attempt of attempts) {
    const key = toLocalDayKey(attempt.attemptedAt);
    if (key) {
      activeDaySet.add(key);
    }
  }

  for (const revision of revisions) {
    if (revision.status === 'completed' && revision.completedAt) {
      const key = toLocalDayKey(revision.completedAt);
      if (key) {
        activeDaySet.add(key);
      }
    }
  }

  if (activeDaySet.size === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      activeDays: 0,
      lastActiveDate: null,
    };
  }

  const sortedDays = [...activeDaySet].sort();
  let longestStreak = 1;
  let running = 1;

  for (let i = 1; i < sortedDays.length; i += 1) {
    const prev = new Date(`${sortedDays[i - 1]}T12:00:00`);
    const curr = new Date(`${sortedDays[i]}T12:00:00`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000));

    if (diffDays === 1) {
      running += 1;
      longestStreak = Math.max(longestStreak, running);
    } else {
      running = 1;
    }
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = `${yesterday.getFullYear()}-${pad(yesterday.getMonth() + 1)}-${pad(
    yesterday.getDate(),
  )}`;

  let currentStreak = 0;
  let cursorDate: Date | null = null;

  if (activeDaySet.has(todayKey)) {
    cursorDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (activeDaySet.has(yesterdayKey)) {
    cursorDate = yesterday;
  }

  while (cursorDate) {
    const key = `${cursorDate.getFullYear()}-${pad(cursorDate.getMonth() + 1)}-${pad(
      cursorDate.getDate(),
    )}`;

    if (!activeDaySet.has(key)) {
      break;
    }

    currentStreak += 1;
    cursorDate = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      cursorDate.getDate() - 1,
    );
  }

  return {
    currentStreak,
    longestStreak,
    activeDays: activeDaySet.size,
    lastActiveDate: sortedDays[sortedDays.length - 1] ?? null,
  };
}

export function getSolvedTrend(
  attempts: LogicPuzzleAttempt[],
  options: { days?: number; now?: Date } = {},
): LogicTimelinePoint[] {
  const days = options.days ?? 30;
  const now = options.now ?? new Date();
  const dayKeys = buildRecentDayKeys(days, now);
  const windowStart = dayKeys[0] ?? '';

  const firstSolvedByPuzzle = new Map<string, string>();

  for (const attempt of attempts) {
    if (attempt.outcome !== 'solved') {
      continue;
    }

    const key = toLocalDayKey(attempt.attemptedAt);
    if (!key) {
      continue;
    }

    const existing = firstSolvedByPuzzle.get(attempt.puzzleId);
    if (!existing || key < existing) {
      firstSolvedByPuzzle.set(attempt.puzzleId, key);
    }
  }

  let priorSolved = 0;
  const solvedPerDay = new Map<string, number>();

  for (const dayKey of firstSolvedByPuzzle.values()) {
    if (dayKey < windowStart) {
      priorSolved += 1;
    } else {
      solvedPerDay.set(dayKey, (solvedPerDay.get(dayKey) ?? 0) + 1);
    }
  }

  let cumulative = priorSolved;

  return dayKeys.map((date) => {
    const solved = solvedPerDay.get(date) ?? 0;
    cumulative += solved;

    return {
      date,
      label: formatDayLabel(date),
      solved,
      cumulative,
    };
  });
}

export function getDailyActivityTrend(
  attempts: LogicPuzzleAttempt[],
  revisions: LogicPuzzleRevision[],
  options: { days?: number; now?: Date } = {},
): LogicActivityPoint[] {
  const days = options.days ?? 14;
  const now = options.now ?? new Date();
  const dayKeys = buildRecentDayKeys(days, now);
  const attemptsByDay = new Map<string, number>();
  const revisionsByDay = new Map<string, number>();

  for (const attempt of attempts) {
    const key = toLocalDayKey(attempt.attemptedAt);
    if (key) {
      attemptsByDay.set(key, (attemptsByDay.get(key) ?? 0) + 1);
    }
  }

  for (const revision of revisions) {
    if (revision.status === 'completed' && revision.completedAt) {
      const key = toLocalDayKey(revision.completedAt);
      if (key) {
        revisionsByDay.set(key, (revisionsByDay.get(key) ?? 0) + 1);
      }
    }
  }

  return dayKeys.map((date) => {
    const dayAttempts = attemptsByDay.get(date) ?? 0;
    const dayRevisions = revisionsByDay.get(date) ?? 0;

    return {
      date,
      label: formatDayLabel(date),
      attempts: dayAttempts,
      revisions: dayRevisions,
      total: dayAttempts + dayRevisions,
    };
  });
}

export function getWeakReasoningAreas(
  categoryProgress: LogicPuzzleCategoryProgress[],
  limit = 6,
): WeakReasoningCategory[] {
  return [...categoryProgress]
    .filter((cat) => cat.total > 0)
    .sort(
      (a, b) =>
        a.solvedPercent - b.solvedPercent ||
        b.needsRevision - a.needsRevision ||
        b.total - a.total ||
        a.title.localeCompare(b.title),
    )
    .slice(0, limit)
    .map((cat) => ({
      categoryId: cat.categoryId,
      title: cat.title,
      total: cat.total,
      solved: cat.solved,
      needsRevision: cat.needsRevision,
      percent: cat.solvedPercent,
    }));
}
