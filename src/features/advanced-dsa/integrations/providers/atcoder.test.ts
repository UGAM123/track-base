import { describe, expect, it, vi } from 'vitest';

import {
  fetchAtCoderSubmissionsWithFetcher,
  lookupAtCoderProfileWithFetcher,
  parseAtCoderProfile,
  parseAtCoderSubmissions,
} from './atcoder';
import { csesProvider } from './cses';

describe('AtCoder integration provider', () => {
  it('maps ac_rank responses with 1-based global rank', () => {
    const profile = parseAtCoderProfile({ count: 312, rank: 49 }, 'rng_58');

    expect(profile).toEqual({
      providerId: 'atcoder',
      username: 'rng_58',
      displayName: 'rng_58',
      avatarUrl: null,
      profileUrl: 'https://atcoder.jp/users/rng_58',
      stats: {
        totalSolved: 312,
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0,
        ranking: 50,
      },
      statItems: [
        { label: 'Accepted tasks', value: 312 },
        { label: 'Global AC rank', value: '#50' },
      ],
    });
  });

  it('maps AtCoder submissions, normalizes AC to Accepted, and sorts newest first', () => {
    const submissions = parseAtCoderSubmissions([
      {
        id: 1001,
        epoch_second: 1700000000,
        problem_id: 'dp_t',
        contest_id: 'dp',
        user_id: 'alice',
        language: 'C++ 20 (gcc 12.2)',
        point: 100,
        result: 'AC',
      },
      {
        id: 1002,
        epoch_second: 1765000000,
        problem_id: 'abc135_f',
        contest_id: 'abc135',
        user_id: 'alice',
        language: 'Rust (rustc 1.70.0)',
        point: 600,
        result: 'AC',
      },
    ]);

    expect(submissions.map((item) => item.externalId)).toEqual(['1002', '1001']);
    expect(submissions[0]).toMatchObject({
      slug: 'abc135_f',
      number: 'abc135_f',
      status: 'Accepted',
      difficulty: '600',
    });
  });

  it('maps 404 responses to not-found errors', async () => {
    const notFoundFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({}),
    });

    await expect(
      lookupAtCoderProfileWithFetcher('missing_user', notFoundFetch as unknown as typeof fetch),
    ).rejects.toMatchObject({ code: 'not-found' });

    await expect(
      fetchAtCoderSubmissionsWithFetcher(
        'missing_user',
        50,
        notFoundFetch as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({ code: 'not-found' });
  });
});

describe('CSES manual-only provider', () => {
  it('disables automatic lookup and submission sync', async () => {
    expect(csesProvider.capabilities).toEqual({
      profileLookup: false,
      submissionImport: false,
    });
    await expect(csesProvider.lookupProfile('alice')).rejects.toMatchObject({
      code: 'unsupported',
    });
    await expect(csesProvider.fetchSubmissions('alice')).rejects.toMatchObject({
      code: 'unsupported',
    });
  });
});
