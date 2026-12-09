import { describe, expect, it, vi } from 'vitest';

import {
  fetchCodeforcesSubmissionsWithFetcher,
  lookupCodeforcesProfileWithFetcher,
  parseCodeforcesProfile,
  parseCodeforcesSubmissions,
} from './codeforces';

describe('Codeforces integration provider', () => {
  it('maps user.info responses into ExternalProfile with normalized avatar URL and rating stats', () => {
    const profile = parseCodeforcesProfile(
      {
        status: 'OK',
        result: [
          {
            handle: 'tourist',
            firstName: 'Gennady',
            lastName: 'Korotkevich',
            titlePhoto: '//userpic.codeforces.org/422/title/avatar.jpg',
            rating: 3800,
            maxRating: 3979,
            rank: 'legendary grandmaster',
            maxRank: 'legendary grandmaster',
          },
        ],
      },
      'tourist',
    );

    expect(profile).toEqual({
      providerId: 'codeforces',
      username: 'tourist',
      displayName: 'Gennady Korotkevich',
      avatarUrl: 'https://userpic.codeforces.org/422/title/avatar.jpg',
      profileUrl: 'https://codeforces.com/profile/tourist',
      stats: null,
      statItems: [
        { label: 'Rating', value: 3800 },
        { label: 'Max rating', value: 3979 },
        { label: 'Rank', value: 'Legendary Grandmaster' },
        { label: 'Max rank', value: 'Legendary Grandmaster' },
      ],
    });
  });

  it('maps user.status responses and normalizes verdict OK to Accepted', () => {
    const submissions = parseCodeforcesSubmissions({
      status: 'OK',
      result: [
        {
          id: 987654,
          creationTimeSeconds: 1765000000,
          programmingLanguage: 'GNU C++20 (64)',
          verdict: 'OK',
          problem: {
            contestId: 1082,
            index: 'g',
            name: 'Petya and Graph',
            rating: 2400,
          },
        },
        {
          id: 987655,
          creationTimeSeconds: 1765000100,
          programmingLanguage: 'GNU C++20 (64)',
          verdict: 'WRONG_ANSWER',
          problem: {
            contestId: 438,
            index: 'D',
            name: 'The Child and Sequence',
            rating: 2300,
          },
        },
      ],
    });

    expect(submissions).toHaveLength(2);
    expect(submissions[0]).toMatchObject({
      externalId: '987654',
      slug: '1082g',
      number: '1082G',
      title: 'Petya and Graph',
      difficulty: '2400',
      status: 'Accepted',
      language: 'GNU C++20 (64)',
    });
    expect(submissions[1]?.status).toBe('WRONG_ANSWER');
  });

  it('maps Codeforces not-found and rate-limit API responses to IntegrationProviderError', async () => {
    const notFoundFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        status: 'FAILED',
        comment: 'handles: User with handle nobody_123 not found',
      }),
    });

    await expect(
      lookupCodeforcesProfileWithFetcher('nobody_123', notFoundFetch as unknown as typeof fetch),
    ).rejects.toMatchObject({
      code: 'not-found',
    });

    const rateLimitFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({
        status: 'FAILED',
        comment: 'Call limit exceeded',
      }),
    });

    await expect(
      fetchCodeforcesSubmissionsWithFetcher(
        'tourist',
        100,
        rateLimitFetch as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({
      code: 'rate-limited',
      retryable: true,
    });
  });
});
