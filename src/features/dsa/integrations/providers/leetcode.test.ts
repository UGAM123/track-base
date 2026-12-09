import { describe, expect, it } from 'vitest';

import { parseLeetCodeProfile, parseLeetCodeSubmissions } from './leetcode';

describe('LeetCode provider parsing', () => {
  it('maps public profile statistics', () => {
    const profile = parseLeetCodeProfile(
      {
        matchedUser: {
          username: 'learner',
          profile: {
            realName: 'Ada Learner',
            userAvatar: 'https://example.com/avatar.png',
            ranking: 12345,
          },
          submitStatsGlobal: {
            acSubmissionNum: [
              { difficulty: 'All', count: 120 },
              { difficulty: 'Easy', count: 60 },
              { difficulty: 'Medium', count: 50 },
              { difficulty: 'Hard', count: 10 },
            ],
          },
        },
      },
      'learner',
    );

    expect(profile).toMatchObject({
      providerId: 'leetcode',
      username: 'learner',
      displayName: 'Ada Learner',
      stats: {
        totalSolved: 120,
        easySolved: 60,
        mediumSolved: 50,
        hardSolved: 10,
        ranking: 12345,
      },
    });
    expect(profile?.profileUrl).toBe('https://leetcode.com/u/learner/');
  });

  it('returns null when no public user exists', () => {
    expect(parseLeetCodeProfile({ matchedUser: null }, 'missing')).toBeNull();
  });

  it('maps submission timestamps and drops rows without slugs', () => {
    const submissions = parseLeetCodeSubmissions({
      recentAcSubmissionList: [
        {
          id: 1001,
          title: 'Two Sum',
          titleSlug: 'two-sum',
          timestamp: '1765000000',
          statusDisplay: 'Accepted',
          lang: 'typescript',
        },
        {
          id: 1002,
          title: 'No slug',
          titleSlug: '',
          timestamp: '1765000001',
        },
      ],
    });

    expect(submissions).toHaveLength(1);
    expect(submissions[0]).toMatchObject({
      externalId: '1001',
      slug: 'two-sum',
      title: 'Two Sum',
      status: 'Accepted',
      language: 'typescript',
    });
    expect(submissions[0].submittedAt).toBe(new Date(1765000000 * 1000).toISOString());
  });
});
