import { describe, expect, it } from 'vitest';

import { ADVANCED_NAV_ITEMS, ADVANCED_ROUTES } from '../../constants';
import {
  extractLeetCodeRoadmapProblems,
  extractProviderRoadmapProblems,
  matchSubmissions,
  selectRoadmapSubmissions,
  summarizeProviderRoadmapCoverage,
  summarizeRoadmapPlatformCoverage,
} from './matcher';

import type { AdvancedProblem } from '../../types';
import type { ExternalSubmission } from '../types';

function makeProblem(
  overrides: Partial<AdvancedProblem> &
    Pick<AdvancedProblem, 'id' | 'slug' | 'title' | 'platform' | 'externalId'>,
): AdvancedProblem {
  return {
    phaseId: 'phase-1',
    url: null,
    platformDifficulty: 'Hard',
    internalDifficulty: 'very_advanced',
    description: '',
    techniques: ['DFS'],
    prerequisites: [],
    estimatedMinutes: 60,
    categories: [],
    sources: [],
    ...overrides,
  };
}

function makeSubmission(
  overrides: Partial<ExternalSubmission> & Pick<ExternalSubmission, 'externalId' | 'slug'>,
): ExternalSubmission {
  return {
    title: overrides.slug,
    number: null,
    difficulty: null,
    status: 'Accepted',
    language: 'cpp',
    submittedAt: '2026-12-09T10:00:00.000Z',
    raw: {},
    ...overrides,
  };
}

const sampleRoadmap: AdvancedProblem[] = [
  makeProblem({
    id: 'lc-1192',
    slug: 'critical-connections-in-a-network',
    title: 'Critical Connections in a Network',
    platform: 'LeetCode',
    externalId: '1192',
    url: 'https://leetcode.com/problems/critical-connections-in-a-network/',
    sources: [
      {
        id: 'src-1',
        providerId: 'leetcode',
        externalId: '1192',
        url: 'https://leetcode.com/problems/critical-connections-in-a-network/',
        isPrimary: true,
      },
    ],
  }),
  makeProblem({
    id: 'lc-312',
    slug: 'burst-balloons',
    title: 'Burst Balloons',
    platform: 'LeetCode',
    externalId: '312',
    url: 'https://leetcode.com/problems/burst-balloons/',
  }),
  makeProblem({
    id: 'cses-1694',
    slug: 'download-speed',
    title: 'Download Speed',
    platform: 'CSES',
    externalId: '1694',
    url: 'https://cses.fi/problemset/task/1694',
  }),
  makeProblem({
    id: 'cf-1082g',
    slug: 'petya-and-graph',
    title: 'Petya and Graph',
    platform: 'Codeforces',
    externalId: '1082G',
    url: 'https://codeforces.com/problemset/problem/1082/G',
  }),
  makeProblem({
    id: 'ac-dp-t',
    slug: 'atcoder-dp-t-permutation',
    title: 'Permutation',
    platform: 'AtCoder',
    externalId: 'dp_t',
    url: 'https://atcoder.jp/contests/dp/tasks/dp_t',
  }),
];

describe('Advanced DSA navigation', () => {
  it('exposes Settings in the primary Advanced DSA navigation bar', () => {
    expect(ADVANCED_NAV_ITEMS).toContainEqual({
      label: 'Settings',
      to: ADVANCED_ROUTES.settings,
      end: false,
    });
  });
});

describe('extractLeetCodeRoadmapProblems', () => {
  it('keeps only LeetCode problems so CSES/Codeforces/AtCoder numbers never collide', () => {
    const matchable = extractLeetCodeRoadmapProblems(sampleRoadmap);

    expect(matchable.map((problem) => problem.id)).toEqual(['lc-1192', 'lc-312']);

    // LeetCode #1694 ("Reformat Phone Number") must NOT match CSES task 1694 ("Download Speed").
    const collisions = matchSubmissions(
      [
        makeSubmission({
          externalId: 'sub-1',
          slug: 'reformat-phone-number',
          title: 'Reformat Phone Number',
          number: '1694',
        }),
        makeSubmission({
          externalId: 'sub-2',
          slug: 'download-speed',
          title: 'Download Speed',
        }),
      ],
      matchable,
    );

    expect(collisions).toEqual([
      { problemId: null, confidence: 'none' },
      { problemId: null, confidence: 'none' },
    ]);
  });

  it('matches LeetCode submissions by number, slug, and normalized title and keeps newest per problem', () => {
    const matchable = extractLeetCodeRoadmapProblems(sampleRoadmap);
    const selection = selectRoadmapSubmissions(
      [
        makeSubmission({
          externalId: 'older',
          slug: 'critical-connections-in-a-network',
          submittedAt: '2026-12-08T10:00:00.000Z',
        }),
        makeSubmission({
          externalId: 'newer',
          slug: 'critical-connections-in-a-network',
          submittedAt: '2026-12-09T11:00:00.000Z',
        }),
        makeSubmission({
          externalId: 'by-number',
          slug: 'problem-312',
          number: '312',
          title: 'Problem 312',
        }),
        makeSubmission({
          externalId: 'outside-roadmap',
          slug: 'two-sum',
          title: 'Two Sum',
          number: '1',
        }),
      ],
      matchable,
    );

    expect(selection.unmatched).toBe(1);
    expect(selection.selected).toHaveLength(2);
    expect(
      selection.selected.find((entry) => entry.problemId === 'lc-1192')?.submission.externalId,
    ).toBe('newer');
    expect(selection.selected.find((entry) => entry.problemId === 'lc-312')?.confidence).toBe(
      'exact',
    );
  });
});

describe('summarizeRoadmapPlatformCoverage', () => {
  it('reports LeetCode and non-LeetCode platform counts', () => {
    const coverage = summarizeRoadmapPlatformCoverage(sampleRoadmap);

    expect(coverage).toEqual({
      totalCount: 5,
      leetCodeCount: 2,
      nonLeetCodeCount: 3,
      otherPlatforms: [
        { platform: 'AtCoder', count: 1 },
        { platform: 'Codeforces', count: 1 },
        { platform: 'CSES', count: 1 },
      ],
    });
  });

  it('scopes matching to CSES, Codeforces, and AtCoder without cross-platform collisions', () => {
    const csesProblems = extractProviderRoadmapProblems(sampleRoadmap, 'cses');
    const cfProblems = extractProviderRoadmapProblems(sampleRoadmap, 'codeforces');
    const atCoderProblems = extractProviderRoadmapProblems(sampleRoadmap, 'atcoder');

    expect(csesProblems.map((p) => p.id)).toEqual(['cses-1694']);
    expect(cfProblems.map((p) => p.id)).toEqual(['cf-1082g']);
    expect(atCoderProblems.map((p) => p.id)).toEqual(['ac-dp-t']);

    // CSES matches task 1694 and rejects LeetCode #1192
    expect(
      matchSubmissions(
        [
          makeSubmission({ externalId: 's1', slug: 'cses-1694', number: '1694' }),
          makeSubmission({ externalId: 's2', slug: 'problem-1192', number: '1192' }),
        ],
        csesProblems,
      ),
    ).toEqual([
      { problemId: 'cses-1694', confidence: 'exact' },
      { problemId: null, confidence: 'none' },
    ]);

    // Codeforces matches 1082G and 1082/G
    expect(
      matchSubmissions(
        [
          makeSubmission({ externalId: 'cf1', slug: '1082g', number: '1082G' }),
          makeSubmission({ externalId: 'cf2', slug: 'petya', number: '1082/G' }),
        ],
        cfProblems,
      ),
    ).toEqual([
      { problemId: 'cf-1082g', confidence: 'exact' },
      { problemId: 'cf-1082g', confidence: 'exact' },
    ]);

    // AtCoder matches dp_t task id and contest-prefixed title
    expect(
      matchSubmissions(
        [
          makeSubmission({ externalId: 'ac1', slug: 'dp_t', number: 'dp_t' }),
          makeSubmission({ externalId: 'ac2', slug: 'unknown', title: 'T - Permutation' }),
        ],
        atCoderProblems,
      ),
    ).toEqual([
      { problemId: 'ac-dp-t', confidence: 'exact' },
      { problemId: 'ac-dp-t', confidence: 'title' },
    ]);

    expect(summarizeProviderRoadmapCoverage(sampleRoadmap, 'cses').providerCount).toBe(1);
  });
});
