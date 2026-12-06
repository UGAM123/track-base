import { describe, expect, it } from 'vitest';

import { formatDate, getDisplayName, getInitials, pluralize } from './format';

describe('format helpers', () => {
  it('builds initials from up to two words', () => {
    expect(getInitials('Ada Lovelace')).toBe('AL');
    expect(getInitials('  Grace   Brewster Murray Hopper ')).toBe('GB');
    expect(getInitials('')).toBe('?');
  });

  it('prefers the profile display name and falls back to email', () => {
    expect(getDisplayName({ displayName: 'Ada' }, 'ada@example.com')).toBe('Ada');
    expect(getDisplayName({ displayName: '   ' }, 'ada@example.com')).toBe('ada');
    expect(getDisplayName(null, undefined)).toBe('Learner');
  });

  it('formats valid dates and handles invalid values', () => {
    expect(formatDate('2026-01-15T12:00:00.000Z')).toMatch(/Jan/);
    expect(formatDate('not-a-date')).toBe('—');
  });

  it('pluralizes counts', () => {
    expect(pluralize(1, 'tracker')).toBe('tracker');
    expect(pluralize(2, 'tracker')).toBe('trackers');
    expect(pluralize(2, 'entry', 'entries')).toBe('entries');
  });
});
