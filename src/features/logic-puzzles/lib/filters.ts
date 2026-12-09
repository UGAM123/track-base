import type {
  LogicPuzzle,
  LogicPuzzleAttempt,
  LogicPuzzleAttemptOutcome,
  LogicPuzzleDifficulty,
  LogicPuzzleProvenance,
  LogicPuzzleStatus,
  LogicPuzzleView,
} from '../types';

export interface LogicPuzzleLibraryFilters {
  query: string;
  categoryId: string | 'all';
  difficulty: LogicPuzzleDifficulty | 'all';
  status: LogicPuzzleStatus | 'all';
  puzzleType: string | 'all';
  provenance: LogicPuzzleProvenance | 'all';
}

export const DEFAULT_PUZZLE_LIBRARY_FILTERS: LogicPuzzleLibraryFilters = {
  query: '',
  categoryId: 'all',
  difficulty: 'all',
  status: 'all',
  puzzleType: 'all',
  provenance: 'all',
};

export function filterPuzzleViews(
  views: LogicPuzzleView[],
  filters: LogicPuzzleLibraryFilters,
): LogicPuzzleView[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  return views.filter((view) => {
    if (filters.categoryId !== 'all') {
      const inCategory =
        view.primaryCategoryId === filters.categoryId ||
        view.categories.some((category) => category.id === filters.categoryId);

      if (!inCategory) {
        return false;
      }
    }

    if (filters.difficulty !== 'all' && view.difficulty !== filters.difficulty) {
      return false;
    }

    if (filters.status !== 'all' && view.progress.status !== filters.status) {
      return false;
    }

    if (filters.puzzleType !== 'all' && view.puzzleType !== filters.puzzleType) {
      return false;
    }

    if (filters.provenance !== 'all' && view.provenance !== filters.provenance) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      view.title,
      view.summary,
      view.statement,
      view.puzzleType,
      view.sourcePlatform,
      view.primaryCategoryTitle,
      ...view.categories.map((cat) => cat.title),
      ...view.tags,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export interface LogicPuzzleAttemptFilters {
  query: string;
  outcome: LogicPuzzleAttemptOutcome | 'all';
  independence: 'all' | 'independent' | 'with_assistance';
  correctness: 'all' | 'correct' | 'incorrect' | 'ungraded';
}

export const DEFAULT_ATTEMPT_FILTERS: LogicPuzzleAttemptFilters = {
  query: '',
  outcome: 'all',
  independence: 'all',
  correctness: 'all',
};

export function filterAttempts(
  attempts: LogicPuzzleAttempt[],
  puzzlesById: ReadonlyMap<string, Pick<LogicPuzzle, 'title' | 'tags'>>,
  filters: LogicPuzzleAttemptFilters,
): LogicPuzzleAttempt[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  return attempts.filter((attempt) => {
    if (filters.outcome !== 'all' && attempt.outcome !== filters.outcome) {
      return false;
    }

    if (filters.independence === 'independent' && !attempt.solvedIndependently) {
      return false;
    }

    if (filters.independence === 'with_assistance' && attempt.solvedIndependently) {
      return false;
    }

    if (filters.correctness === 'correct' && attempt.isCorrect !== true) {
      return false;
    }

    if (filters.correctness === 'incorrect' && attempt.isCorrect !== false) {
      return false;
    }

    if (filters.correctness === 'ungraded' && attempt.isCorrect !== null) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const puzzle = puzzlesById.get(attempt.puzzleId);
    const haystack = [
      puzzle?.title ?? '',
      ...(puzzle?.tags ?? []),
      attempt.reasoning,
      attempt.submittedAnswer,
      attempt.notes,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}
