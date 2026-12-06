import { describe, expect, it } from 'vitest';

import { getErrorMessage } from './errors';

describe('getErrorMessage', () => {
  it('maps Supabase auth messages to friendly copy', () => {
    expect(getErrorMessage('Invalid login credentials')).toBe('Incorrect email or password.');
  });

  it('maps missing-table Postgrest errors to setup guidance', () => {
    expect(
      getErrorMessage({
        message: 'relation "public.profiles" does not exist',
        code: '42P01',
      }),
    ).toContain('Apply the Supabase migrations');
  });

  it('uses a readable Error message', () => {
    expect(getErrorMessage(new Error('Network unavailable'))).toBe('Network unavailable');
  });

  it('falls back for unknown values', () => {
    expect(getErrorMessage(null)).toBe('Something went wrong. Please try again.');
    expect(getErrorMessage(null, 'Custom fallback')).toBe('Custom fallback');
  });

  it('accepts a non-empty string', () => {
    expect(getErrorMessage('A custom issue')).toBe('A custom issue');
  });
});
