import {
  ADVANCED_ATTEMPT_OUTCOME_LABELS,
  ADVANCED_DIFFICULTIES,
  ADVANCED_REVISION_OUTCOME_LABELS,
} from '../constants';

import type {
  AdvancedActivityItem,
  AdvancedAttempt,
  AdvancedCategoryProgress,
  AdvancedCategorySummary,
  AdvancedDifficulty,
  AdvancedDifficultyProgress,
  AdvancedPhase,
  AdvancedPlatformProgress,
  AdvancedProblem,
  AdvancedProblemStatus,
  AdvancedProblemView,
  AdvancedProgress,
  AdvancedRevision,
} from '../types';

export interface AdvancedProgressTotals {
  total: number;
  solved: number;
  attempted: number;
  pending: number;
  needsRevision: number;
  solvedPercent: number;
}

export function completionPercent(solved: number, total: number): number {
  if (total <= 0) {
    return 0;
  }

  return Math.round((solved / total) * 100);
}

export function statusFor(
  progressByProblemId: Map<string, AdvancedProgress>,
  problemId: string,
): AdvancedProblemStatus {
  return progressByProblemId.get(problemId)?.status ?? 'not_started';
}

export function calculateProgress(
  problemIds: Iterable<string>,
  progressByProblemId: Map<string, AdvancedProgress>,
): AdvancedProgressTotals {
  let total = 0;
  let solved = 0;
  let attempted = 0;
  let pending = 0;
  let needsRevision = 0;

  for (const problemId of problemIds) {
    total += 1;

    switch (statusFor(progressByProblemId, problemId)) {
      case 'solved':
        solved += 1;
        break;
      case 'attempted':
        attempted += 1;
        break;
      case 'needs_revision':
        needsRevision += 1;
        break;
      default:
        pending += 1;
    }
  }

  return {
    total,
    solved,
    attempted,
    pending,
    needsRevision,
    solvedPercent: completionPercent(solved, total),
  };
}

export function flattenRoadmapProblems(phases: AdvancedPhase[]): AdvancedProblem[] {
  const problems = new Map<string, AdvancedProblem>();

  for (const phase of phases) {
    for (const problem of phase.problems) {
      problems.set(problem.id, problem);
    }
  }

  return [...problems.values()].sort((a, b) => a.title.localeCompare(b.title));
}

export function buildProblemViews(
  phases: AdvancedPhase[],
  userTrackerId: string,
  progressByProblemId: Map<string, AdvancedProgress>,
  revisions: AdvancedRevision[],
  attempts: AdvancedAttempt[],
): AdvancedProblemView[] {
  const nextRevisionByProblem = getNextRevisionByProblem(revisions);
  const attemptCounts = new Map<string, number>();
  const phaseTitles = new Map(phases.map((phase) => [phase.id, phase.title]));

  for (const attempt of attempts) {
    attemptCounts.set(attempt.problemId, (attemptCounts.get(attempt.problemId) ?? 0) + 1);
  }

  return flattenRoadmapProblems(phases).map((problem) => ({
    ...problem,
    phaseTitle: phaseTitles.get(problem.phaseId) ?? 'Advanced',
    progress:
      progressByProblemId.get(problem.id) ?? createDefaultProgress(userTrackerId, problem.id),
    nextRevision: nextRevisionByProblem.get(problem.id) ?? null,
    attemptCount: attemptCounts.get(problem.id) ?? 0,
  }));
}

export function createDefaultProgress(userTrackerId: string, problemId: string): AdvancedProgress {
  return {
    id: null,
    userTrackerId,
    problemId,
    status: 'not_started',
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

export function getNextRevisionByProblem(
  revisions: AdvancedRevision[],
): Map<string, AdvancedRevision> {
  const next = new Map<string, AdvancedRevision>();

  for (const revision of revisions) {
    if (revision.status !== 'scheduled') {
      continue;
    }

    const current = next.get(revision.problemId);
    if (!current || new Date(revision.dueAt).getTime() < new Date(current.dueAt).getTime()) {
      next.set(revision.problemId, revision);
    }
  }

  return next;
}

export function getPhaseProblemIds(phase: AdvancedPhase): string[] {
  return phase.problems.map((problem) => problem.id);
}

export function getCategoryProgressList(
  phases: AdvancedPhase[],
  progressByProblemId: Map<string, AdvancedProgress>,
): AdvancedCategoryProgress[] {
  const accumulator = new Map<
    string,
    {
      category: AdvancedCategorySummary;
      total: number;
      solved: number;
      attempted: number;
      needsRevision: number;
    }
  >();

  for (const phase of phases) {
    for (const problem of phase.problems) {
      const status = statusFor(progressByProblemId, problem.id);

      for (const category of problem.categories) {
        const entry = accumulator.get(category.id) ?? {
          category,
          total: 0,
          solved: 0,
          attempted: 0,
          needsRevision: 0,
        };

        entry.total += 1;
        if (status === 'solved') entry.solved += 1;
        if (status === 'attempted') entry.attempted += 1;
        if (status === 'needs_revision') entry.needsRevision += 1;
        accumulator.set(category.id, entry);
      }
    }
  }

  return [...accumulator.values()]
    .map((entry) => ({
      ...entry,
      percent: completionPercent(entry.solved, entry.total),
    }))
    .sort((a, b) => a.percent - b.percent || a.category.title.localeCompare(b.category.title));
}

export function getDifficultyProgress(
  problems: AdvancedProblem[],
  progressByProblemId: Map<string, AdvancedProgress>,
): AdvancedDifficultyProgress[] {
  return ADVANCED_DIFFICULTIES.map((difficulty) => {
    const matching = problems.filter((problem) => problem.internalDifficulty === difficulty);
    const solved = matching.filter(
      (problem) => statusFor(progressByProblemId, problem.id) === 'solved',
    ).length;

    return {
      difficulty,
      total: matching.length,
      solved,
      percent: completionPercent(solved, matching.length),
    };
  });
}

export function getPlatformProgress(
  problems: AdvancedProblem[],
  progressByProblemId: Map<string, AdvancedProgress>,
): AdvancedPlatformProgress[] {
  const platforms = [...new Set(problems.map((problem) => problem.platform))].sort((a, b) =>
    a.localeCompare(b),
  );

  return platforms.map((platform) => {
    const matching = problems.filter((problem) => problem.platform === platform);
    const solved = matching.filter(
      (problem) => statusFor(progressByProblemId, problem.id) === 'solved',
    ).length;

    return {
      platform,
      total: matching.length,
      solved,
      percent: completionPercent(solved, matching.length),
    };
  });
}

export function getRecentActivity(
  attempts: AdvancedAttempt[],
  revisions: AdvancedRevision[],
  problemsById: Map<string, AdvancedProblem>,
  limit = 8,
): AdvancedActivityItem[] {
  const items: AdvancedActivityItem[] = [];

  for (const attempt of attempts) {
    const problem = problemsById.get(attempt.problemId);
    if (!problem) {
      continue;
    }

    items.push({
      id: `attempt-${attempt.id}`,
      type: 'attempt',
      problemId: attempt.problemId,
      problemTitle: problem.title,
      label: `Attempt · ${ADVANCED_ATTEMPT_OUTCOME_LABELS[attempt.outcome]}`,
      timestamp: attempt.attemptedAt,
    });
  }

  for (const revision of revisions) {
    if (revision.status !== 'completed' || !revision.outcome || !revision.completedAt) {
      continue;
    }

    const problem = problemsById.get(revision.problemId);
    if (!problem) {
      continue;
    }

    items.push({
      id: `revision-${revision.id}`,
      type: 'revision',
      problemId: revision.problemId,
      problemTitle: problem.title,
      label: `Revision · ${ADVANCED_REVISION_OUTCOME_LABELS[revision.outcome]}`,
      timestamp: revision.completedAt,
    });
  }

  return items
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

export function countByStatus(
  progressByProblemId: Map<string, AdvancedProgress>,
): Record<AdvancedProblemStatus, number> {
  const counts: Record<AdvancedProblemStatus, number> = {
    not_started: 0,
    attempted: 0,
    solved: 0,
    needs_revision: 0,
  };

  for (const progress of progressByProblemId.values()) {
    counts[progress.status] += 1;
  }

  return counts;
}

export function collectCategories(phases: AdvancedPhase[]): AdvancedCategorySummary[] {
  const categories = new Map<string, AdvancedCategorySummary>();

  for (const phase of phases) {
    for (const problem of phase.problems) {
      for (const category of problem.categories) {
        categories.set(category.id, category);
      }
    }
  }

  return [...categories.values()].sort((a, b) => a.title.localeCompare(b.title));
}

export function collectTechniques(phases: AdvancedPhase[]): string[] {
  const techniques = new Set<string>();

  for (const phase of phases) {
    for (const problem of phase.problems) {
      for (const technique of problem.techniques) {
        techniques.add(technique);
      }
    }
  }

  return [...techniques].sort((a, b) => a.localeCompare(b));
}

export function collectPlatforms(phases: AdvancedPhase[]): string[] {
  const platforms = new Set<string>();

  for (const phase of phases) {
    for (const problem of phase.problems) {
      platforms.add(problem.platform);
    }
  }

  return [...platforms].sort((a, b) => a.localeCompare(b));
}

export function getDifficultyLabel(difficulty: AdvancedDifficulty): string {
  return difficulty === 'very_advanced'
    ? 'Very Advanced'
    : difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}
