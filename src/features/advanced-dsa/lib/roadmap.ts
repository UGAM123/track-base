import { statusFor } from './progress';

import type {
  AdvancedDifficulty,
  AdvancedPhase,
  AdvancedProblemStatus,
  AdvancedProgress,
} from '../types';

export interface AdvancedRoadmapFilters {
  search: string;
  difficulty: AdvancedDifficulty | 'all';
  status: AdvancedProblemStatus | 'all';
  platform: string | 'all';
  category: string | 'all';
  technique: string | 'all';
  hideCompleted: boolean;
}

export const DEFAULT_ADVANCED_ROADMAP_FILTERS: AdvancedRoadmapFilters = {
  search: '',
  difficulty: 'all',
  status: 'all',
  platform: 'all',
  category: 'all',
  technique: 'all',
  hideCompleted: false,
};

function includesQuery(value: string | null | undefined, query: string): boolean {
  return Boolean(value && value.toLowerCase().includes(query));
}

function hasProblemFilters(filters: AdvancedRoadmapFilters): boolean {
  return (
    filters.difficulty !== 'all' ||
    filters.status !== 'all' ||
    filters.platform !== 'all' ||
    filters.category !== 'all' ||
    filters.technique !== 'all' ||
    filters.hideCompleted
  );
}

export function filterAdvancedRoadmap(
  phases: AdvancedPhase[],
  progressByProblemId: Map<string, AdvancedProgress>,
  filters: AdvancedRoadmapFilters,
): AdvancedPhase[] {
  const query = filters.search.trim().toLowerCase();

  return phases.flatMap((phase) => {
    const phaseMatches =
      !query ||
      includesQuery(phase.title, query) ||
      includesQuery(phase.description, query) ||
      includesQuery(phase.slug, query);

    const problems = phase.problems.filter((problem) => {
      const status = statusFor(progressByProblemId, problem.id);
      const searchMatches =
        !query ||
        phaseMatches ||
        includesQuery(problem.title, query) ||
        includesQuery(problem.slug, query) ||
        includesQuery(problem.platform, query) ||
        includesQuery(problem.externalId, query) ||
        includesQuery(problem.description, query) ||
        problem.techniques.some((technique) => includesQuery(technique, query)) ||
        problem.categories.some((category) => includesQuery(category.title, query));

      if (!searchMatches) {
        return false;
      }

      if (filters.difficulty !== 'all' && problem.internalDifficulty !== filters.difficulty) {
        return false;
      }

      if (filters.platform !== 'all' && problem.platform !== filters.platform) {
        return false;
      }

      if (
        filters.category !== 'all' &&
        !problem.categories.some((category) => category.id === filters.category)
      ) {
        return false;
      }

      if (filters.technique !== 'all' && !problem.techniques.includes(filters.technique)) {
        return false;
      }

      if (filters.status !== 'all' && status !== filters.status) {
        return false;
      }

      if (filters.hideCompleted && status === 'solved') {
        return false;
      }

      return true;
    });

    const keepEmptyPhase = problems.length === 0 && phaseMatches && !hasProblemFilters(filters);

    return problems.length > 0 || keepEmptyPhase ? [{ ...phase, problems }] : [];
  });
}

export function countRoadmapProblems(phases: AdvancedPhase[]): number {
  const ids = new Set<string>();

  for (const phase of phases) {
    for (const problem of phase.problems) {
      ids.add(problem.id);
    }
  }

  return ids.size;
}
