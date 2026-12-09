import { describe, expect, it } from 'vitest';

import {
  createProblemMatcher,
  matchSubmissions,
  normalizeImportSlug,
  normalizeImportTitle,
  selectRoadmapSubmissions,
} from './matcher';

import type { MatchableProblem } from './matcher';
import type { ExternalSubmission } from '../types';

const problems: MatchableProblem[] = [
  { id: 'p1', slug: 'two-sum', title: 'Two Sum', problemNumber: '1' },
  {
    id: 'p2',
    slug: 'valid-parentheses',
    title: 'Valid Parentheses',
    problemNumber: '20',
  },
];

function submission(overrides: Partial<ExternalSubmission>): ExternalSubmission {
  return {
    externalId: 'sub-1',
    slug: 'two-sum',
    title: 'Two Sum',
    number: null,
    difficulty: null,
    status: 'Accepted',
    language: 'typescript',
    submittedAt: '2026-12-01T10:00:00.000Z',
    raw: {},
    ...overrides,
  };
}

describe('import matching', () => {
  it('normalizes slugs and titles consistently', () => {
    expect(normalizeImportSlug('  Two_Sum ')).toBe('two-sum');
    expect(normalizeImportSlug('--Valid---Parentheses--')).toBe('valid-parentheses');
    expect(normalizeImportTitle('  Two-Sum!! ')).toBe('two sum');
  });

  it('matches by problem number first', () => {
    expect(createProblemMatcher(problems)(submission({ number: '020' }))).toEqual({
      problemId: 'p2',
      confidence: 'exact',
    });
  });

  it('matches by slug when no number is available', () => {
    expect(createProblemMatcher(problems)(submission({ slug: 'Valid_Parentheses' }))).toEqual({
      problemId: 'p2',
      confidence: 'slug',
    });
  });

  it('falls back to a normalized title', () => {
    expect(
      createProblemMatcher(problems)(submission({ slug: 'unknown-slug', title: 'two   sum' })),
    ).toEqual({ problemId: 'p1', confidence: 'title' });
  });

  it('returns no match for unknown submissions', () => {
    expect(
      matchSubmissions(
        [submission({ slug: 'median-of-two-sorted-arrays', title: 'Median of Two Sorted Arrays' })],
        problems,
      ),
    ).toEqual([{ problemId: null, confidence: 'none' }]);
  });
});

describe('roadmap submission selection', () => {
  it('drops submissions outside the roadmap and keeps the newest per problem', () => {
    const selection = selectRoadmapSubmissions(
      [
        submission({
          externalId: 'old-two-sum',
          slug: 'two-sum',
          title: 'Two Sum',
          submittedAt: '2026-01-01T10:00:00.000Z',
        }),
        submission({
          externalId: 'outside-roadmap',
          slug: 'median-of-two-sorted-arrays',
          title: 'Median of Two Sorted Arrays',
          submittedAt: '2026-01-02T10:00:00.000Z',
        }),
        submission({
          externalId: 'new-two-sum',
          slug: 'two-sum',
          title: 'Two Sum',
          submittedAt: '2026-02-01T10:00:00.000Z',
        }),
      ],
      problems,
    );

    expect(selection.unmatched).toBe(1);
    expect(selection.selected).toHaveLength(1);
    expect(selection.selected[0]).toMatchObject({
      problemId: 'p1',
      confidence: 'slug',
      submission: { externalId: 'new-two-sum' },
    });
  });

  it('returns an empty selection when no submission belongs to the roadmap', () => {
    expect(
      selectRoadmapSubmissions(
        [
          submission({
            slug: 'median-of-two-sorted-arrays',
            title: 'Median of Two Sorted Arrays',
          }),
        ],
        problems,
      ),
    ).toEqual({ selected: [], unmatched: 1 });
  });
});
