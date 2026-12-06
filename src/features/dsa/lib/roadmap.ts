import type { DsaDifficulty, DsaPhase, DsaProblemStatus, DsaProgress } from '../types';
import { statusFor } from './progress';

export interface DsaRoadmapFilters {
  search: string;
  difficulty: DsaDifficulty | 'all';
  status: DsaProblemStatus | 'all';
  platform: string | 'all';
  hideCompleted: boolean;
}

export const DEFAULT_ROADMAP_FILTERS: DsaRoadmapFilters = {
  search: '',
  difficulty: 'all',
  status: 'all',
  platform: 'all',
  hideCompleted: false,
};

function includesQuery(value: string | null | undefined, query: string): boolean {
  return Boolean(value && value.toLowerCase().includes(query));
}

function hasProblemFilters(filters: DsaRoadmapFilters): boolean {
  return (
    filters.difficulty !== 'all' ||
    filters.status !== 'all' ||
    filters.platform !== 'all' ||
    filters.hideCompleted
  );
}

export function filterRoadmap(
  phases: DsaPhase[],
  progressByProblemId: Map<string, DsaProgress>,
  filters: DsaRoadmapFilters,
): DsaPhase[] {
  const query = filters.search.trim().toLowerCase();

  return phases.flatMap((phase) => {
    const phaseMatches =
      !query ||
      includesQuery(phase.title, query) ||
      includesQuery(phase.description, query) ||
      includesQuery(phase.slug, query);

    const topics = phase.topics.flatMap((topic) => {
      const topicMatches =
        !query ||
        includesQuery(topic.title, query) ||
        includesQuery(topic.description, query) ||
        includesQuery(topic.slug, query);

      const problems = topic.problems.filter((item) => {
        const problem = item.problem;
        const status = statusFor(progressByProblemId, problem.id);
        const searchMatches =
          !query ||
          phaseMatches ||
          topicMatches ||
          includesQuery(problem.title, query) ||
          includesQuery(problem.slug, query) ||
          includesQuery(problem.platform, query) ||
          includesQuery(problem.problemNumber, query);

        if (!searchMatches) {
          return false;
        }

        if (filters.difficulty !== 'all' && problem.difficulty !== filters.difficulty) {
          return false;
        }

        if (filters.platform !== 'all' && problem.platform !== filters.platform) {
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

      const keepEmptyTopic = problems.length === 0 && topicMatches && !hasProblemFilters(filters);

      return problems.length > 0 || keepEmptyTopic ? [{ ...topic, problems }] : [];
    });

    return topics.length > 0 ? [{ ...phase, topics }] : [];
  });
}

export function getRoadmapPlatforms(phases: DsaPhase[]): string[] {
  const platforms = new Set<string>();

  for (const phase of phases) {
    for (const topic of phase.topics) {
      for (const item of topic.problems) {
        platforms.add(item.problem.platform);
      }
    }
  }

  return [...platforms].sort((a, b) => a.localeCompare(b));
}

export function countRoadmapProblems(phases: DsaPhase[]): number {
  const ids = new Set<string>();

  for (const phase of phases) {
    for (const topic of phase.topics) {
      for (const item of topic.problems) {
        ids.add(item.problem.id);
      }
    }
  }

  return ids.size;
}
