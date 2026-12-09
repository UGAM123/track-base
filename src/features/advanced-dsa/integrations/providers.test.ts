import { describe, expect, it } from 'vitest';

import { mapCodeforcesProblemset } from './codeforces';
import {
  atcoderUrl,
  codeforcesUrl,
  csesUrl,
  getProviderAdapter,
  leetcodeUrl,
  parseAtCoderReference,
  parseCodeforcesReference,
  parseCsesReference,
  parseLeetCodeReference,
  parseProviderReference,
  providerAdapters,
} from './providers';

describe('LeetCode references', () => {
  it('parses URLs, slugs, and numeric ids', () => {
    expect(parseLeetCodeReference('https://leetcode.com/problems/network-delay-time/')).toEqual({
      providerId: 'leetcode',
      externalId: 'network-delay-time',
      url: leetcodeUrl('network-delay-time'),
    });
    expect(parseLeetCodeReference('Network-Delay-Time')).toMatchObject({
      externalId: 'network-delay-time',
      url: leetcodeUrl('network-delay-time'),
    });
    expect(parseLeetCodeReference('743')).toEqual({
      providerId: 'leetcode',
      externalId: '743',
      url: null,
    });
    expect(parseLeetCodeReference('not a reference')).toBeNull();
  });
});

describe('CSES references', () => {
  it('parses task URLs and numeric ids', () => {
    expect(parseCsesReference('https://cses.fi/problemset/task/1682')).toEqual({
      providerId: 'cses',
      externalId: '1682',
      url: csesUrl('1682'),
    });
    expect(parseCsesReference('1682')).toMatchObject({ externalId: '1682' });
    expect(parseCsesReference('abc')).toBeNull();
  });
});

describe('Codeforces references', () => {
  it('parses URLs and compact ids', () => {
    expect(parseCodeforcesReference('https://codeforces.com/problemset/problem/1082/G')).toEqual({
      providerId: 'codeforces',
      externalId: '1082G',
      url: codeforcesUrl('1082', 'G'),
    });
    expect(parseCodeforcesReference('1082G')).toMatchObject({ externalId: '1082G' });
    expect(parseCodeforcesReference('1082/G')).toMatchObject({ externalId: '1082G' });
    expect(parseCodeforcesReference('hello')).toBeNull();
  });
});

describe('AtCoder references', () => {
  it('parses task URLs and task ids', () => {
    expect(parseAtCoderReference('https://atcoder.jp/contests/abc135/tasks/abc135_f')).toEqual({
      providerId: 'atcoder',
      externalId: 'abc135_f',
      url: atcoderUrl('abc135', 'abc135_f'),
    });
    expect(parseAtCoderReference('abc135_f')).toEqual({
      providerId: 'atcoder',
      externalId: 'abc135_f',
      url: atcoderUrl('abc135', 'abc135_f'),
    });
    expect(parseAtCoderReference('abc135/f')).toEqual({
      providerId: 'atcoder',
      externalId: 'abc135_f',
      url: atcoderUrl('abc135', 'abc135_f'),
    });
    expect(parseAtCoderReference('no-match')).toBeNull();
  });
});

describe('provider detection', () => {
  it('detects compact Codeforces ids before LeetCode slugs', () => {
    expect(parseProviderReference('1082G')).toMatchObject({ providerId: 'codeforces' });
    expect(parseProviderReference('abc135_f')).toMatchObject({ providerId: 'atcoder' });
    expect(parseProviderReference('two-sum')).toMatchObject({ providerId: 'leetcode' });
    expect(parseProviderReference('1000')).toMatchObject({ providerId: 'leetcode' });
    expect(parseProviderReference('???')).toBeNull();
  });

  it('exposes adapters and their capabilities', () => {
    expect(providerAdapters.map((adapter) => adapter.id)).toEqual([
      'leetcode',
      'cses',
      'codeforces',
      'atcoder',
    ]);
    expect(getProviderAdapter('codeforces')?.capabilities.supportsAutomaticLookup).toBe(true);
    expect(getProviderAdapter('leetcode')?.capabilities.supportsAutomaticLookup).toBe(false);
    expect(getProviderAdapter('missing')).toBeUndefined();
  });
});

describe('Codeforces problemset mapping', () => {
  it('maps official API rows into provider-neutral problems', () => {
    const mapped = mapCodeforcesProblemset({
      status: 'OK',
      result: {
        problems: [
          {
            contestId: 1082,
            index: 'G',
            name: 'Minimum Possible LCM',
            rating: 2400,
            tags: ['math'],
          },
          { index: 'A', name: 'Missing contest' },
        ],
      },
    });

    expect(mapped).toEqual([
      {
        providerId: 'codeforces',
        externalId: '1082G',
        title: 'Minimum Possible LCM',
        url: codeforcesUrl('1082', 'G'),
        rating: 2400,
        tags: ['math'],
      },
    ]);
  });

  it('returns an empty list for non-OK or malformed payloads', () => {
    expect(mapCodeforcesProblemset({ status: 'FAILED' })).toEqual([]);
    expect(mapCodeforcesProblemset(null)).toEqual([]);
    expect(mapCodeforcesProblemset('nope')).toEqual([]);
  });
});
