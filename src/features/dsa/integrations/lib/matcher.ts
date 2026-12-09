import type { ExternalSubmission } from '../types';

export type ImportMatchConfidence = 'exact' | 'slug' | 'title' | 'manual' | 'none';

export interface MatchableProblem {
  id: string;
  slug: string;
  title: string;
  problemNumber: string | null;
}

export interface ProblemMatch {
  problemId: string | null;
  confidence: ImportMatchConfidence;
}

export interface MatchedSubmission {
  submission: ExternalSubmission;
  problemId: string;
  confidence: ImportMatchConfidence;
}

export interface RoadmapSelection {
  selected: MatchedSubmission[];
  /** Accepted submissions that did not match any roadmap problem. */
  unmatched: number;
}

export function normalizeImportTitle(value: string): string {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizeImportSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeNumber(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const trimmed = value.trim().replace(/^#/, '');

  if (!trimmed) {
    return null;
  }

  return /^\d+$/.test(trimmed) ? String(Number(trimmed)) : trimmed.toLowerCase();
}

const NO_MATCH: ProblemMatch = { problemId: null, confidence: 'none' };

/**
 * Builds an index-backed matcher. Roadmap slugs are the strongest signal,
 * followed by problem numbers and exact normalized titles.
 */
export function createProblemMatcher(
  problems: MatchableProblem[],
): (submission: ExternalSubmission) => ProblemMatch {
  const byNumber = new Map<string, string>();
  const bySlug = new Map<string, string>();
  const byTitle = new Map<string, string>();

  for (const problem of problems) {
    const number = normalizeNumber(problem.problemNumber);

    if (number && !byNumber.has(number)) {
      byNumber.set(number, problem.id);
    }

    const slug = normalizeImportSlug(problem.slug);

    if (slug && !bySlug.has(slug)) {
      bySlug.set(slug, problem.id);
    }

    const title = normalizeImportTitle(problem.title);

    if (title && !byTitle.has(title)) {
      byTitle.set(title, problem.id);
    }
  }

  return (submission) => {
    const number = normalizeNumber(submission.number);

    if (number) {
      const problemId = byNumber.get(number);

      if (problemId) {
        return { problemId, confidence: 'exact' };
      }
    }

    const slug = normalizeImportSlug(submission.slug);

    if (slug) {
      const problemId = bySlug.get(slug);

      if (problemId) {
        return { problemId, confidence: 'slug' };
      }
    }

    const title = normalizeImportTitle(submission.title);

    if (title) {
      const problemId = byTitle.get(title);

      if (problemId) {
        return { problemId, confidence: 'title' };
      }
    }

    return NO_MATCH;
  };
}

export function matchSubmissions(
  submissions: ExternalSubmission[],
  problems: MatchableProblem[],
): ProblemMatch[] {
  const match = createProblemMatcher(problems);
  return submissions.map(match);
}

/**
 * Keeps only submissions that match a roadmap problem, and only the newest
 * submission for each problem. This is what automatic sync imports: everything
 * else is outside the trackable roadmap and would clutter the review queue.
 */
export function selectRoadmapSubmissions(
  submissions: ExternalSubmission[],
  problems: MatchableProblem[],
): RoadmapSelection {
  const match = createProblemMatcher(problems);
  const latest = new Map<string, MatchedSubmission>();
  let unmatched = 0;

  for (const submission of submissions) {
    const result = match(submission);

    if (!result.problemId) {
      unmatched += 1;
      continue;
    }

    const current = latest.get(result.problemId);

    if (!current || submission.submittedAt > current.submission.submittedAt) {
      latest.set(result.problemId, {
        submission,
        problemId: result.problemId,
        confidence: result.confidence,
      });
    }
  }

  return { selected: [...latest.values()], unmatched };
}
