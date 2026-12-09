import { describe, expect, it } from 'vitest';

import {
  DEFAULT_REVISION_INTERVALS,
  classifyRevision,
  fromDateTimeLocalValue,
  parseRevisionIntervals,
  planFirstRevision,
  planNextRevision,
  startOfDay,
  toDateTimeLocalValue,
  validateRevisionIntervals,
} from './revision-schedule';

function daysFromNow(iso: string, now: Date): number {
  const due = startOfDay(new Date(iso)).getTime();
  const today = startOfDay(now).getTime();
  return Math.round((due - today) / 86_400_000);
}

describe('advanced revision scheduling', () => {
  const now = new Date(2026, 6, 10, 9, 30);

  it('schedules the first revision using the first configured interval', () => {
    const plan = planFirstRevision(DEFAULT_REVISION_INTERVALS, now);

    expect(plan.intervalIndex).toBe(0);
    expect(plan.intervalDays).toBe(1);
    expect(daysFromNow(plan.dueAt, now)).toBe(1);
  });

  it('supports custom interval lists', () => {
    const plan = planFirstRevision([2, 5, 9], now);

    expect(plan.intervalDays).toBe(2);
    expect(daysFromNow(plan.dueAt, now)).toBe(2);
  });

  it('advances one step for good and two steps for easy', () => {
    const intervals = [1, 3, 7, 14, 30];

    expect(planNextRevision(intervals, 0, 'good', now)).toMatchObject({
      intervalIndex: 1,
      intervalDays: 3,
    });
    expect(planNextRevision(intervals, 0, 'easy', now)).toMatchObject({
      intervalIndex: 2,
      intervalDays: 7,
    });
  });

  it('repeats the current interval for again and hard', () => {
    const intervals = [1, 3, 7];

    expect(planNextRevision(intervals, 1, 'again', now)).toMatchObject({
      intervalIndex: 1,
      intervalDays: 3,
    });
    expect(planNextRevision(intervals, 1, 'hard', now)).toMatchObject({
      intervalIndex: 1,
      intervalDays: 3,
    });
  });

  it('stops after the final interval for good and easy outcomes', () => {
    const intervals = [1, 3, 7];

    expect(planNextRevision(intervals, 2, 'good', now)).toBeNull();
    expect(planNextRevision(intervals, 2, 'easy', now)).toBeNull();
    expect(planNextRevision(intervals, 2, 'again', now)?.intervalIndex).toBe(2);
  });
});

describe('advanced revision interval validation', () => {
  it('accepts ascending positive whole days', () => {
    expect(validateRevisionIntervals([1, 3, 7, 14, 30])).toBeNull();
  });

  it('rejects empty, unsorted, duplicate, and out-of-range intervals', () => {
    expect(validateRevisionIntervals([])).toMatch(/at least one/i);
    expect(validateRevisionIntervals([3, 1])).toMatch(/ascending/i);
    expect(validateRevisionIntervals([1, 1])).toMatch(/ascending/i);
    expect(validateRevisionIntervals([1, 0])).toMatch(/whole days/i);
    expect(validateRevisionIntervals([1, 366])).toMatch(/whole days/i);
  });

  it('parses comma-separated interval input', () => {
    expect(parseRevisionIntervals('1, 3, 7')).toEqual([1, 3, 7]);
    expect(parseRevisionIntervals('1, nope')).toBeNull();
    expect(parseRevisionIntervals('')).toBeNull();
  });
});

describe('advanced revision dates', () => {
  it('classifies revisions as overdue, today, or upcoming', () => {
    const reference = new Date(2026, 11, 6, 12, 0);

    expect(classifyRevision(new Date(2026, 11, 5, 23, 0).toISOString(), reference)).toBe('overdue');
    expect(classifyRevision(new Date(2026, 11, 6, 8, 0).toISOString(), reference)).toBe('today');
    expect(classifyRevision(new Date(2026, 11, 7, 8, 0).toISOString(), reference)).toBe('upcoming');
  });

  it('round-trips datetime-local values', () => {
    const local = '2026-12-06T14:30';
    const iso = fromDateTimeLocalValue(local);

    expect(iso).not.toBeNull();
    expect(toDateTimeLocalValue(iso as string)).toBe(local);
    expect(fromDateTimeLocalValue('')).toBeNull();
    expect(fromDateTimeLocalValue('not-a-date')).toBeNull();
  });
});
