import { describe, expect, it } from 'vitest';

import {
  countRoadmapProblems,
  DEFAULT_ROADMAP_FILTERS,
  filterRoadmap,
  getRoadmapPlatforms,
} from './roadmap';

import type { DsaPhase, DsaProgress } from '../types';

function makeProgress(problemId: string, status: DsaProgress['status']): DsaProgress {
  return {
    id: `progress-${problemId}`,
    userTrackerId: 'tracker-1',
    problemId,
    status,
    notes: '',
    approach: '',
    timeComplexity: '',
    spaceComplexity: '',
    lastAttemptedAt: null,
    solvedAt: null,
    updatedAt: null,
  };
}

const roadmap: DsaPhase[] = [
  {
    id: 'phase-1',
    slug: 'foundations',
    title: 'Foundations',
    description: 'Core patterns.',
    sortOrder: 1,
    topics: [
      {
        id: 'topic-1',
        phaseId: 'phase-1',
        slug: 'arrays',
        title: 'Arrays',
        description: 'Indexing and scanning.',
        sortOrder: 1,
        prerequisites: [],
        problems: [
          {
            sortOrder: 1,
            problem: {
              id: 'a',
              slug: 'two-sum',
              title: 'Two Sum',
              platform: 'LeetCode',
              problemNumber: '1',
              url: 'https://leetcode.com/problems/two-sum/',
              difficulty: 'easy',
            },
          },
          {
            sortOrder: 2,
            problem: {
              id: 'b',
              slug: 'three-sum',
              title: '3Sum',
              platform: 'LeetCode',
              problemNumber: '15',
              url: 'https://leetcode.com/problems/3sum/',
              difficulty: 'medium',
            },
          },
        ],
      },
      {
        id: 'topic-2',
        phaseId: 'phase-1',
        slug: 'graphs',
        title: 'Graphs',
        description: 'Traversal.',
        sortOrder: 2,
        prerequisites: [],
        problems: [
          {
            sortOrder: 1,
            problem: {
              id: 'c',
              slug: 'number-of-islands',
              title: 'Number of Islands',
              platform: 'HackerRank',
              problemNumber: null,
              url: null,
              difficulty: 'medium',
            },
          },
        ],
      },
    ],
  },
];

const emptyProgress = new Map<string, DsaProgress>();

describe('roadmap filtering', () => {
  it('returns every phase and topic with the default filters', () => {
    const filtered = filterRoadmap(roadmap, emptyProgress, DEFAULT_ROADMAP_FILTERS);

    expect(filtered).toHaveLength(1);
    expect(filtered[0].topics).toHaveLength(2);
    expect(filtered[0].topics[0].problems).toHaveLength(2);
  });

  it('matches problem titles and keeps only matching topics', () => {
    const filtered = filterRoadmap(roadmap, emptyProgress, {
      ...DEFAULT_ROADMAP_FILTERS,
      search: 'sum',
    });

    expect(filtered).toHaveLength(1);
    expect(filtered[0].topics.map((topic) => topic.id)).toEqual(['topic-1']);
    expect(filtered[0].topics[0].problems.map((item) => item.problem.id)).toEqual(['a', 'b']);
  });

  it('filters by status, difficulty, and platform', () => {
    const progress = new Map<string, DsaProgress>([['a', makeProgress('a', 'solved')]]);

    const solvedOnly = filterRoadmap(roadmap, progress, {
      ...DEFAULT_ROADMAP_FILTERS,
      status: 'solved',
    });
    expect(solvedOnly.flatMap((phase) => phase.topics)).toHaveLength(1);
    expect(solvedOnly[0].topics[0].problems[0].problem.id).toBe('a');

    const hardOnly = filterRoadmap(roadmap, emptyProgress, {
      ...DEFAULT_ROADMAP_FILTERS,
      difficulty: 'hard',
    });
    expect(hardOnly).toHaveLength(0);

    const hackerRankOnly = filterRoadmap(roadmap, emptyProgress, {
      ...DEFAULT_ROADMAP_FILTERS,
      platform: 'HackerRank',
    });
    expect(hackerRankOnly[0].topics[0].problems[0].problem.id).toBe('c');
  });

  it('hides solved problems and de-duplicates roadmap counts', () => {
    const progress = new Map<string, DsaProgress>([['a', makeProgress('a', 'solved')]]);

    const hidden = filterRoadmap(roadmap, progress, {
      ...DEFAULT_ROADMAP_FILTERS,
      hideCompleted: true,
    });
    expect(hidden[0].topics[0].problems.map((item) => item.problem.id)).toEqual(['b']);

    expect(countRoadmapProblems(roadmap)).toBe(3);
    expect(getRoadmapPlatforms(roadmap)).toEqual(['HackerRank', 'LeetCode']);
  });
});
