import type {
  DsaActivityItem,
  DsaAttempt,
  DsaDifficulty,
  DsaDifficultyProgress,
  DsaPhase,
  DsaProblem,
  DsaProblemStatus,
  DsaProblemView,
  DsaProgress,
  DsaRevision,
  DsaTopic,
  DsaTopicProgress,
  DsaTopicSummary,
} from '../types';
import {
  DSA_ATTEMPT_OUTCOME_LABELS,
  DSA_DIFFICULTIES,
  DSA_REVISION_OUTCOME_LABELS,
} from '../constants';

export interface DsaProgressTotals {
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
  progressByProblemId: Map<string, DsaProgress>,
  problemId: string,
): DsaProblemStatus {
  return progressByProblemId.get(problemId)?.status ?? 'not_started';
}

export function calculateProgress(
  problemIds: Iterable<string>,
  progressByProblemId: Map<string, DsaProgress>,
): DsaProgressTotals {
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

export function flattenRoadmapProblems(phases: DsaPhase[]): DsaProblem[] {
  const problems = new Map<string, DsaProblem>();

  for (const phase of phases) {
    for (const topic of phase.topics) {
      for (const item of topic.problems) {
        problems.set(item.problem.id, item.problem);
      }
    }
  }

  return [...problems.values()].sort((a, b) => a.title.localeCompare(b.title));
}

export function buildProblemTopicIndex(phases: DsaPhase[]): Map<string, DsaTopicSummary[]> {
  const index = new Map<string, DsaTopicSummary[]>();

  for (const phase of phases) {
    for (const topic of phase.topics) {
      for (const item of topic.problems) {
        const topics = index.get(item.problem.id) ?? [];
        if (!topics.some((entry) => entry.id === topic.id)) {
          topics.push({ id: topic.id, slug: topic.slug, title: topic.title });
        }
        index.set(item.problem.id, topics);
      }
    }
  }

  return index;
}

export function buildProblemViews(
  phases: DsaPhase[],
  userTrackerId: string,
  progressByProblemId: Map<string, DsaProgress>,
  revisions: DsaRevision[],
  attempts: DsaAttempt[],
): DsaProblemView[] {
  const topicIndex = buildProblemTopicIndex(phases);
  const nextRevisionByProblem = getNextRevisionByProblem(revisions);
  const attemptCounts = new Map<string, number>();

  for (const attempt of attempts) {
    attemptCounts.set(attempt.problemId, (attemptCounts.get(attempt.problemId) ?? 0) + 1);
  }

  return flattenRoadmapProblems(phases).map((problem) => ({
    ...problem,
    topics: topicIndex.get(problem.id) ?? [],
    progress:
      progressByProblemId.get(problem.id) ?? createDefaultProgress(userTrackerId, problem.id),
    nextRevision: nextRevisionByProblem.get(problem.id) ?? null,
    attemptCount: attemptCounts.get(problem.id) ?? 0,
  }));
}

export function createDefaultProgress(userTrackerId: string, problemId: string): DsaProgress {
  return {
    id: null,
    userTrackerId,
    problemId,
    status: 'not_started',
    notes: '',
    approach: '',
    timeComplexity: '',
    spaceComplexity: '',
    lastAttemptedAt: null,
    solvedAt: null,
    updatedAt: null,
  };
}

export function getNextRevisionByProblem(revisions: DsaRevision[]): Map<string, DsaRevision> {
  const next = new Map<string, DsaRevision>();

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

export function getTopicProgress(
  topic: DsaTopic,
  progressByProblemId: Map<string, DsaProgress>,
): DsaTopicProgress {
  const totals = calculateProgress(
    topic.problems.map((item) => item.problem.id),
    progressByProblemId,
  );

  return {
    topic: { id: topic.id, slug: topic.slug, title: topic.title },
    total: totals.total,
    solved: totals.solved,
    attempted: totals.attempted,
    needsRevision: totals.needsRevision,
    percent: totals.solvedPercent,
  };
}

export function getPhaseProblemIds(phase: DsaPhase): string[] {
  const ids = new Set<string>();

  for (const topic of phase.topics) {
    for (const item of topic.problems) {
      ids.add(item.problem.id);
    }
  }

  return [...ids];
}

export function getTopicProgressList(
  phases: DsaPhase[],
  progressByProblemId: Map<string, DsaProgress>,
): DsaTopicProgress[] {
  return phases.flatMap((phase) =>
    phase.topics.map((topic) => getTopicProgress(topic, progressByProblemId)),
  );
}

export function getDifficultyProgress(
  problems: DsaProblem[],
  progressByProblemId: Map<string, DsaProgress>,
): DsaDifficultyProgress[] {
  return DSA_DIFFICULTIES.map((difficulty) => {
    const matching = problems.filter((problem) => problem.difficulty === difficulty);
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

export function getRecentActivity(
  attempts: DsaAttempt[],
  revisions: DsaRevision[],
  problemsById: Map<string, DsaProblem>,
  limit = 8,
): DsaActivityItem[] {
  const items: DsaActivityItem[] = [];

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
      label: `Attempt · ${DSA_ATTEMPT_OUTCOME_LABELS[attempt.outcome]}`,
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
      label: `Revision · ${DSA_REVISION_OUTCOME_LABELS[revision.outcome]}`,
      timestamp: revision.completedAt,
    });
  }

  return items
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

export function countByStatus(
  progressByProblemId: Map<string, DsaProgress>,
): Record<DsaProblemStatus, number> {
  const counts: Record<DsaProblemStatus, number> = {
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

export function getDifficultyLabel(difficulty: DsaDifficulty): string {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}
