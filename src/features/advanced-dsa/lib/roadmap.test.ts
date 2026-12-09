import { describe, expect, it } from 'vitest';

import {
  countRoadmapProblems,
  DEFAULT_ADVANCED_ROADMAP_FILTERS,
  filterAdvancedRoadmap,
} from './roadmap';

import type {
  AdvancedCategorySummary,
  AdvancedPhase,
  AdvancedProblem,
  AdvancedProgress,
} from '../types';

const graphCategory: AdvancedCategorySummary = { id: 'cat-graph', slug: 'graph', title: 'Graphs' };
const dpCategory: AdvancedCategorySummary = { id: 'cat-dp', slug: 'dp', title: 'DP' };

function makeProblem(id: string, overrides: Partial<AdvancedProblem> = {}): AdvancedProblem {
  return {
    id,
    phaseId: 'phase-1',
    slug: id,
    title: `Problem ${id}`,
    platform: 'LeetCode',
    externalId: id,
    url: null,
    platformDifficulty: 'Hard',
    internalDifficulty: 'advanced',
    description: '',
    techniques: ['BFS'],
    prerequisites: [],
    estimatedMinutes: 60,
    categories: [graphCategory],
    sources: [],
    ...overrides,
  };
}

function makeProgress(problemId: string, status: AdvancedProgress['status']): AdvancedProgress {
  return {
    id: `progress-${problemId}`,
    userTrackerId: 'tracker-1',
    problemId,
    status,
    approach: '',
    solution: '',
    notes: '',
    timeComplexity: '',
    spaceComplexity: '',
    timeSpentMinutes: null,
    hintsUsed: 0,
    solvedIndependently: false,
    lastAttemptedAt: null,
    solvedAt: null,
    updatedAt: null,
  };
}

const problemA = makeProblem('a', { title: 'Shortest Path', techniques: ['Dijkstra'] });
const problemB = makeProblem('b', {
  title: 'Knapsack',
  internalDifficulty: 'very_advanced',
  platform: 'Codeforces',
  categories: [dpCategory],
  techniques: ['DP'],
});
const problemC = makeProblem('c', {
  title: 'Max Flow',
  internalDifficulty: 'expert',
  categories: [graphCategory, dpCategory],
  techniques: ['Dinic'],
});

const roadmap: AdvancedPhase[] = [
  {
    id: 'phase-1',
    slug: 'graphs',
    title: 'Graph Algorithms',
    description: 'Deep graph work',
    sortOrder: 1,
    problems: [problemA, problemB],
  },
  {
    id: 'phase-2',
    slug: 'flow',
    title: 'Network Flow',
    description: '',
    sortOrder: 2,
    problems: [problemC],
  },
];

const solvedB = new Map<string, AdvancedProgress>([['b', makeProgress('b', 'solved')]]);

describe('advanced roadmap filtering', () => {
  it('matches phase titles and problem fields in search', () => {
    expect(
      filterAdvancedRoadmap(roadmap, new Map(), {
        ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
        search: 'graph algorithms',
      }).map((phase) => phase.id),
    ).toEqual(['phase-1']);

    const byTechnique = filterAdvancedRoadmap(roadmap, new Map(), {
      ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
      search: 'dinic',
    });
    expect(byTechnique.flatMap((phase) => phase.problems.map((problem) => problem.id))).toEqual([
      'c',
    ]);

    const byCategory = filterAdvancedRoadmap(roadmap, new Map(), {
      ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
      search: 'dp',
    });
    expect(byCategory.flatMap((phase) => phase.problems.map((problem) => problem.id))).toEqual([
      'b',
      'c',
    ]);
  });

  it('filters by internal difficulty, platform, category, and technique', () => {
    expect(
      filterAdvancedRoadmap(roadmap, new Map(), {
        ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
        difficulty: 'very_advanced',
      }).flatMap((phase) => phase.problems.map((problem) => problem.id)),
    ).toEqual(['b']);

    expect(
      filterAdvancedRoadmap(roadmap, new Map(), {
        ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
        platform: 'Codeforces',
      }).flatMap((phase) => phase.problems.map((problem) => problem.id)),
    ).toEqual(['b']);

    expect(
      filterAdvancedRoadmap(roadmap, new Map(), {
        ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
        category: 'cat-graph',
      }).flatMap((phase) => phase.problems.map((problem) => problem.id)),
    ).toEqual(['a', 'c']);

    expect(
      filterAdvancedRoadmap(roadmap, new Map(), {
        ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
        technique: 'DP',
      }).flatMap((phase) => phase.problems.map((problem) => problem.id)),
    ).toEqual(['b']);
  });

  it('filters by status and hides solved problems', () => {
    expect(
      filterAdvancedRoadmap(roadmap, solvedB, {
        ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
        status: 'solved',
      }).flatMap((phase) => phase.problems.map((problem) => problem.id)),
    ).toEqual(['b']);

    expect(
      filterAdvancedRoadmap(roadmap, solvedB, {
        ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
        hideCompleted: true,
      }).flatMap((phase) => phase.problems.map((problem) => problem.id)),
    ).toEqual(['a', 'c']);
  });

  it('drops empty phases when filters are active and counts unique problems', () => {
    const filtered = filterAdvancedRoadmap(roadmap, new Map(), {
      ...DEFAULT_ADVANCED_ROADMAP_FILTERS,
      difficulty: 'expert',
    });

    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('phase-2');
    expect(countRoadmapProblems(roadmap)).toBe(3);
  });
});
