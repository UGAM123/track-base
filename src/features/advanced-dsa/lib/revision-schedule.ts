import type { AdvancedRevisionOutcome } from '../types';

export const DEFAULT_REVISION_INTERVALS: number[] = [1, 3, 7, 14, 30];

export interface RevisionPlan {
  intervalDays: number;
  intervalIndex: number;
  dueAt: string;
}

export type RevisionBucket = 'overdue' | 'today' | 'upcoming';

export const MAX_REVISION_INTERVALS = 10;
export const MAX_REVISION_INTERVAL_DAYS = 365;

export function sortIntervals(intervals: number[]): number[] {
  return [...intervals].sort((a, b) => a - b);
}

export function validateRevisionIntervals(intervals: number[]): string | null {
  if (intervals.length === 0) {
    return 'Add at least one revision interval.';
  }

  if (intervals.length > MAX_REVISION_INTERVALS) {
    return `Use no more than ${MAX_REVISION_INTERVALS} intervals.`;
  }

  for (const interval of intervals) {
    if (!Number.isInteger(interval) || interval < 1 || interval > MAX_REVISION_INTERVAL_DAYS) {
      return `Intervals must be whole days between 1 and ${MAX_REVISION_INTERVAL_DAYS}.`;
    }
  }

  for (let index = 1; index < intervals.length; index += 1) {
    if (intervals[index] <= intervals[index - 1]) {
      return 'Intervals must be in ascending order without duplicates.';
    }
  }

  return null;
}

export function parseRevisionIntervals(value: string): number[] | null {
  const parts = value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return null;
  }

  const intervals = parts.map((part) => Number(part));

  if (intervals.some((interval) => !Number.isFinite(interval))) {
    return null;
  }

  return intervals;
}

export function addDays(from: Date, days: number): Date {
  const next = new Date(from);
  next.setDate(next.getDate() + days);
  return next;
}

export function planFirstRevision(
  intervals: number[] = DEFAULT_REVISION_INTERVALS,
  now = new Date(),
): RevisionPlan {
  const safeIntervals = intervals.length > 0 ? intervals : DEFAULT_REVISION_INTERVALS;
  const intervalDays = safeIntervals[0];

  return {
    intervalDays,
    intervalIndex: 0,
    dueAt: addDays(now, intervalDays).toISOString(),
  };
}

/**
 * Advances an advanced-revision schedule after an outcome.
 *
 * - `again` and `hard` repeat the current interval.
 * - `good` advances one step.
 * - `easy` advances two steps.
 *
 * Returns null when the last configured interval has been completed.
 */
export function planNextRevision(
  intervals: number[],
  currentIndex: number,
  outcome: AdvancedRevisionOutcome,
  now = new Date(),
): RevisionPlan | null {
  const safeIntervals = intervals.length > 0 ? intervals : DEFAULT_REVISION_INTERVALS;
  const lastIndex = safeIntervals.length - 1;
  const index = Math.min(Math.max(currentIndex, 0), lastIndex);

  if (index >= lastIndex && (outcome === 'good' || outcome === 'easy')) {
    return null;
  }

  let nextIndex = index;

  if (outcome === 'good') {
    nextIndex = index + 1;
  } else if (outcome === 'easy') {
    nextIndex = index + 2;
  }

  nextIndex = Math.min(nextIndex, lastIndex);
  const intervalDays = safeIntervals[nextIndex];

  return {
    intervalDays,
    intervalIndex: nextIndex,
    dueAt: addDays(now, intervalDays).toISOString(),
  };
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function classifyRevision(dueAt: string, now = new Date()): RevisionBucket {
  const due = startOfDay(new Date(dueAt));
  const today = startOfDay(now);

  if (due.getTime() < today.getTime()) {
    return 'overdue';
  }

  if (due.getTime() === today.getTime()) {
    return 'today';
  }

  return 'upcoming';
}

/** Formats an ISO timestamp for a browser datetime-local input. */
export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const pad = (value: number) => String(value).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

/** Converts a datetime-local value to an ISO timestamp, or null when invalid. */
export function fromDateTimeLocalValue(value: string): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}
