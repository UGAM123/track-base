import { describe, expect, it } from 'vitest';

import { isAcceptedStatus, parseManualImport } from './manual-import';

describe('Advanced DSA manual LeetCode import', () => {
  const fixedNow = new Date('2026-12-09T12:00:00.000Z');

  it('parses LeetCode URLs, slugs, and numbered titles', () => {
    const result = parseManualImport(
      [
        'https://leetcode.com/problems/critical-connections-in-a-network/',
        '#312 Burst Balloons',
        'sum-of-distances-in-tree',
      ].join('\n'),
      fixedNow,
    );

    expect(result.errors).toEqual([]);
    expect(result.submissions.map((item) => ({ slug: item.slug, number: item.number }))).toEqual([
      { slug: 'critical-connections-in-a-network', number: null },
      { slug: 'burst-balloons', number: '312' },
      { slug: 'sum-of-distances-in-tree', number: null },
    ]);
  });

  it('parses JSON submission arrays and checks accepted statuses', () => {
    const result = parseManualImport(
      JSON.stringify([
        {
          id: '991',
          titleSlug: 'shortest-palindrome',
          title: 'Shortest Palindrome',
          statusDisplay: 'Accepted',
          timestamp: 1765000000,
        },
      ]),
      fixedNow,
    );

    expect(result.errors).toEqual([]);
    expect(result.submissions).toHaveLength(1);
    expect(result.submissions[0]?.slug).toBe('shortest-palindrome');
    expect(isAcceptedStatus('Accepted')).toBe(true);
    expect(isAcceptedStatus('Wrong Answer')).toBe(false);
  });
});
