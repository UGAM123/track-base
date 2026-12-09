import { describe, expect, it } from 'vitest';

import {
  describeDuplicateSignal,
  findDuplicate,
  normalizeTitle,
  normalizeUrl,
  partitionDuplicates,
} from './duplicates';

import type { ProblemIdentity } from './duplicates';

function identity(overrides: Partial<ProblemIdentity> = {}): ProblemIdentity {
  return {
    platform: 'LeetCode',
    externalId: '743',
    slug: 'network-delay-time',
    title: 'Network Delay Time',
    url: 'https://leetcode.com/problems/network-delay-time/',
    ...overrides,
  };
}

describe('duplicate normalization', () => {
  it('normalizes titles and URLs', () => {
    expect(normalizeTitle('  Network-Delay   TIME! ')).toBe('network delay time');
    expect(normalizeUrl('https://www.LeetCode.com/problems/Network-Delay-Time/?x=1#top')).toBe(
      'leetcode.com/problems/network-delay-time',
    );
    expect(normalizeUrl('not a url')).toBeNull();
  });
});

describe('advanced duplicate detection', () => {
  const existing = [
    identity(),
    identity({
      platform: 'CSES',
      externalId: '1682',
      slug: 'cses-planets',
      title: 'Planets and Kingdoms',
      url: 'https://cses.fi/problemset/task/1682',
    }),
  ];

  it('matches on platform and external id first', () => {
    const match = findDuplicate(
      identity({ slug: 'another-slug', title: 'Another title', url: null }),
      existing,
    );

    expect(match?.signal).toBe('platform-external-id');
    expect(describeDuplicateSignal(match?.signal ?? 'slug')).toMatch(/external id/i);
  });

  it('matches on slug, title, and normalized URL', () => {
    expect(
      findDuplicate(
        identity({ platform: 'AtCoder', externalId: 'x', title: 'Different', url: null }),
        existing,
      )?.signal,
    ).toBe('slug');

    expect(
      findDuplicate(
        identity({ platform: 'AtCoder', externalId: 'y', slug: 'different', url: null }),
        existing,
      )?.signal,
    ).toBe('title');

    expect(
      findDuplicate(
        identity({
          platform: 'AtCoder',
          externalId: 'z',
          slug: 'different',
          title: 'Different',
          url: 'https://www.leetcode.com/problems/network-delay-time/',
        }),
        existing,
      )?.signal,
    ).toBe('url');
  });

  it('matches equivalent statements when provided', () => {
    const match = findDuplicate(
      identity({
        platform: 'Codeforces',
        externalId: '99A',
        slug: 'different',
        title: 'Different',
        url: null,
        statementKey: 'Network Delay Time',
      }),
      [identity({ statementKey: 'network-delay-time' })],
    );

    expect(match?.signal).toBe('statement');
  });

  it('partitions duplicates and records the skipped problem and replacement match', () => {
    const { accepted, skipped } = partitionDuplicates(
      [
        identity({ externalId: '900', slug: 'new-problem', title: 'New Problem', url: null }),
        identity({
          externalId: '901',
          slug: 'network-delay-time',
          title: 'Duplicate copy',
          url: null,
        }),
        identity({
          platform: 'CSES',
          externalId: '1682',
          slug: 'cses-planets',
          title: 'Planets and Kingdoms',
          url: 'https://cses.fi/problemset/task/1682',
        }),
      ],
      existing,
    );

    expect(accepted).toHaveLength(1);
    expect(accepted[0].slug).toBe('new-problem');
    expect(skipped).toHaveLength(2);
    expect(skipped.map((entry) => entry.match.signal)).toEqual(['slug', 'platform-external-id']);
    expect(skipped[0].match.existing.slug).toBe('network-delay-time');
  });
});
