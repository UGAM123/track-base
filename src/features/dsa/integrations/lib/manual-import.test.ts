import { describe, expect, it } from 'vitest';

import { isAcceptedStatus, parseManualImport } from './manual-import';

const now = new Date('2026-12-09T10:00:00.000Z');

describe('manual import parsing', () => {
  it('parses a JSON array of submission objects', () => {
    const result = parseManualImport(
      JSON.stringify([
        {
          titleSlug: 'two-sum',
          title: 'Two Sum',
          questionId: '1',
          statusDisplay: 'Accepted',
          timestamp: 1765000000,
        },
        {
          slug: 'valid-parentheses',
          title: 'Valid Parentheses',
          number: '20',
          status: 'Accepted',
        },
      ]),
      now,
    );

    expect(result.errors).toEqual([]);
    expect(result.submissions).toHaveLength(2);
    expect(result.submissions[0]).toMatchObject({
      slug: 'two-sum',
      title: 'Two Sum',
      number: '1',
      status: 'Accepted',
    });
    expect(result.submissions[0].submittedAt).toBe(new Date(1765000000 * 1000).toISOString());
    expect(result.submissions[1].slug).toBe('valid-parentheses');
  });

  it('accepts a { submissions: [...] } wrapper and a single object', () => {
    const wrapped = parseManualImport(
      JSON.stringify({ submissions: [{ titleSlug: 'two-sum' }] }),
      now,
    );
    const single = parseManualImport(JSON.stringify({ titleSlug: 'two-sum' }), now);

    expect(wrapped.submissions).toHaveLength(1);
    expect(single.submissions).toHaveLength(1);
  });

  it('parses newline lists and derives slugs from titles', () => {
    const result = parseManualImport(
      `#1 Two Sum
valid-parentheses
Two Sum`,
      now,
    );

    expect(result.errors).toEqual([]);
    expect(result.submissions.map((item) => item.slug)).toEqual(['two-sum', 'valid-parentheses']);
    expect(result.submissions[0].number).toBe('1');
  });

  it('deduplicates rows with the same external id', () => {
    const result = parseManualImport('two-sum\ntwo-sum', now);

    expect(result.submissions).toHaveLength(1);
  });

  it('reports malformed input instead of throwing', () => {
    expect(parseManualImport('   ', now).errors[0]).toMatch(/at least one/i);
    expect(parseManualImport('{ nope', now).errors[0]).toMatch(/could not be parsed/i);
    expect(parseManualImport('[]', now).errors[0]).toMatch(/no submissions/i);
    expect(parseManualImport('[{"title": 12}]', now).errors).toHaveLength(1);
    expect(parseManualImport('[42]', now).errors[0]).toMatch(/must be an object/i);
  });

  it('recognizes accepted status variants', () => {
    expect(isAcceptedStatus('Accepted')).toBe(true);
    expect(isAcceptedStatus('ac')).toBe(true);
    expect(isAcceptedStatus('Wrong Answer')).toBe(false);
  });
});
