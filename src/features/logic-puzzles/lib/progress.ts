import { LOGIC_PUZZLE_DIFFICULTIES } from '../constants';

import type {
  LogicPuzzle,
  LogicPuzzleAttempt,
  LogicPuzzleCategory,
  LogicPuzzleCategoryProgress,
  LogicPuzzleDifficulty,
  LogicPuzzleDifficultyProgress,
  LogicPuzzleProgress,
  LogicPuzzleRevision,
  LogicPuzzleStatus,
  LogicPuzzleTotals,
  LogicPuzzleView,
} from '../types';

const DIFFICULTY_RANK: Record<LogicPuzzleDifficulty, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
  expert: 3,
};

export function createDefaultPuzzleProgress(
  userTrackerId: string,
  puzzleId: string,
): LogicPuzzleProgress {
  return {
    id: null,
    userTrackerId,
    puzzleId,
    status: 'not_started',
    reasoningDraft: '',
    workspaceState: {},
    submittedAnswer: '',
    isCorrect: null,
    hintsRevealed: 0,
    hintsUsed: 0,
    timeSpentMinutes: null,
    solvedIndependently: false,
    solutionRevealed: false,
    notes: '',
    lastAttemptedAt: null,
    solvedAt: null,
    updatedAt: null,
  };
}

export function toPercent(numerator: number, denominator: number): number {
  if (denominator <= 0) {
    return 0;
  }

  return Math.round((numerator / denominator) * 100);
}

export function calculatePuzzleProgress(
  puzzleIds: string[],
  progressByPuzzle: ReadonlyMap<string, LogicPuzzleProgress>,
): LogicPuzzleTotals {
  const uniqueIds = [...new Set(puzzleIds)];
  let notStarted = 0;
  let attempted = 0;
  let solved = 0;
  let needsRevision = 0;

  for (const puzzleId of uniqueIds) {
    const status: LogicPuzzleStatus = progressByPuzzle.get(puzzleId)?.status ?? 'not_started';

    switch (status) {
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
        notStarted += 1;
        break;
    }
  }

  const total = uniqueIds.length;
  const engaged = solved + attempted + needsRevision;

  return {
    total,
    notStarted,
    attempted,
    solved,
    needsRevision,
    solvedPercent: toPercent(solved, total),
    engagedPercent: toPercent(engaged, total),
  };
}

export function getCategoryProgressList(
  categories: LogicPuzzleCategory[],
  puzzles: LogicPuzzle[],
  progressByPuzzle: ReadonlyMap<string, LogicPuzzleProgress>,
): LogicPuzzleCategoryProgress[] {
  const puzzleIdsByCategory = new Map<string, string[]>();

  for (const puzzle of puzzles) {
    const linkedCategoryIds = new Set<string>([
      puzzle.primaryCategoryId,
      ...puzzle.categories.map((cat) => cat.id),
    ]);

    for (const categoryId of linkedCategoryIds) {
      const bucket = puzzleIdsByCategory.get(categoryId) ?? [];
      bucket.push(puzzle.id);
      puzzleIdsByCategory.set(categoryId, bucket);
    }
  }

  return [...categories]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title))
    .map((category) => {
      const ids = puzzleIdsByCategory.get(category.id) ?? [];
      const totals = calculatePuzzleProgress(ids, progressByPuzzle);

      return {
        categoryId: category.id,
        slug: category.slug,
        title: category.title,
        description: category.description,
        isCustom: category.isCustom,
        ...totals,
      };
    });
}

export function getDifficultyProgressList(
  puzzles: LogicPuzzle[],
  progressByPuzzle: ReadonlyMap<string, LogicPuzzleProgress>,
): LogicPuzzleDifficultyProgress[] {
  return LOGIC_PUZZLE_DIFFICULTIES.map((difficulty) => {
    const ids = puzzles
      .filter((puzzle) => puzzle.difficulty === difficulty)
      .map((puzzle) => puzzle.id);

    return {
      difficulty,
      ...calculatePuzzleProgress(ids, progressByPuzzle),
    };
  });
}

export function buildPuzzleViews(
  categories: LogicPuzzleCategory[],
  puzzles: LogicPuzzle[],
  userTrackerId: string,
  progressByPuzzle: ReadonlyMap<string, LogicPuzzleProgress>,
  revisions: LogicPuzzleRevision[],
  attempts: LogicPuzzleAttempt[],
): LogicPuzzleView[] {
  const categoryTitles = new Map(categories.map((cat) => [cat.id, cat.title]));
  const scheduledByPuzzle = new Map<string, LogicPuzzleRevision>();

  for (const revision of revisions) {
    if (revision.status === 'scheduled') {
      scheduledByPuzzle.set(revision.puzzleId, revision);
    }
  }

  const attemptCounts = new Map<string, number>();
  for (const attempt of attempts) {
    attemptCounts.set(attempt.puzzleId, (attemptCounts.get(attempt.puzzleId) ?? 0) + 1);
  }

  return puzzles.map((puzzle) => ({
    ...puzzle,
    primaryCategoryTitle: categoryTitles.get(puzzle.primaryCategoryId) ?? 'Uncategorized',
    progress:
      progressByPuzzle.get(puzzle.id) ?? createDefaultPuzzleProgress(userTrackerId, puzzle.id),
    nextRevision: scheduledByPuzzle.get(puzzle.id) ?? null,
    attemptCount: attemptCounts.get(puzzle.id) ?? 0,
  }));
}

export function getPuzzlesNeedingRevision(views: LogicPuzzleView[]): LogicPuzzleView[] {
  return views
    .filter((view) => view.progress.status === 'needs_revision')
    .sort((a, b) => {
      const aTime = a.progress.lastAttemptedAt ? new Date(a.progress.lastAttemptedAt).getTime() : 0;
      const bTime = b.progress.lastAttemptedAt ? new Date(b.progress.lastAttemptedAt).getTime() : 0;
      return bTime - aTime || a.title.localeCompare(b.title);
    });
}

/**
 * Recommends the next puzzles to practice:
 * 1. Puzzles marked `needs_revision` (revisit struggled reasoning)
 * 2. Puzzles marked `attempted` (finish open deductions)
 * 3. `not_started` puzzles in weaker categories, stepping gently from Beginner upward.
 */
export function getRecommendedNextPuzzles(
  views: LogicPuzzleView[],
  categoryProgress: LogicPuzzleCategoryProgress[],
  limit = 4,
): LogicPuzzleView[] {
  if (limit <= 0) {
    return [];
  }

  const categoryCompletion = new Map(
    categoryProgress.map((entry) => [entry.categoryId, entry.solvedPercent]),
  );

  const candidates = views.filter((view) => view.progress.status !== 'solved');

  const statusPriority: Record<Exclude<LogicPuzzleStatus, 'solved'>, number> = {
    needs_revision: 0,
    attempted: 1,
    not_started: 2,
  };

  return [...candidates]
    .sort((a, b) => {
      const pA = statusPriority[a.progress.status as Exclude<LogicPuzzleStatus, 'solved'>] ?? 2;
      const pB = statusPriority[b.progress.status as Exclude<LogicPuzzleStatus, 'solved'>] ?? 2;

      if (pA !== pB) {
        return pA - pB;
      }

      const catCompA = categoryCompletion.get(a.primaryCategoryId) ?? 0;
      const catCompB = categoryCompletion.get(b.primaryCategoryId) ?? 0;

      if (catCompA !== catCompB) {
        return catCompA - catCompB;
      }

      const diffDiff = DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
      if (diffDiff !== 0) {
        return diffDiff;
      }

      return a.title.localeCompare(b.title);
    })
    .slice(0, limit);
}

export interface DuplicatePuzzleConflict {
  reason: 'slug' | 'title' | 'source_url';
  value: string;
  puzzleIds: [string, string];
}

export function normalizePuzzleTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/\s+puzzle$/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function findDuplicatePuzzles(
  puzzles: Pick<LogicPuzzle, 'id' | 'slug' | 'title' | 'sourceUrl'>[],
): DuplicatePuzzleConflict[] {
  const conflicts: DuplicatePuzzleConflict[] = [];
  const bySlug = new Map<string, string>();
  const byTitle = new Map<string, string>();
  const byUrl = new Map<string, string>();

  for (const puzzle of puzzles) {
    const slugKey = puzzle.slug.trim().toLowerCase();
    const existingSlug = bySlug.get(slugKey);
    if (existingSlug) {
      conflicts.push({ reason: 'slug', value: slugKey, puzzleIds: [existingSlug, puzzle.id] });
    } else {
      bySlug.set(slugKey, puzzle.id);
    }

    const titleKey = normalizePuzzleTitle(puzzle.title);
    const existingTitle = byTitle.get(titleKey);
    if (titleKey && existingTitle) {
      conflicts.push({ reason: 'title', value: titleKey, puzzleIds: [existingTitle, puzzle.id] });
    } else if (titleKey) {
      byTitle.set(titleKey, puzzle.id);
    }

    if (puzzle.sourceUrl) {
      const urlKey = puzzle.sourceUrl.trim().toLowerCase().replace(/\/+$/, '');
      const existingUrl = byUrl.get(urlKey);
      if (existingUrl) {
        conflicts.push({
          reason: 'source_url',
          value: urlKey,
          puzzleIds: [existingUrl, puzzle.id],
        });
      } else {
        byUrl.set(urlKey, puzzle.id);
      }
    }
  }

  return conflicts;
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  return base || 'custom-puzzle';
}
