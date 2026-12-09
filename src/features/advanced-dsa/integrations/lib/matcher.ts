import type { AdvancedProblem } from '../../types';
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
  /** Accepted submissions that did not match any LeetCode problem in the advanced roadmap. */
  unmatched: number;
}

export interface RoadmapPlatformBreakdown {
  platform: string;
  count: number;
}

export interface RoadmapPlatformCoverage {
  totalCount: number;
  leetCodeCount: number;
  nonLeetCodeCount: number;
  otherPlatforms: RoadmapPlatformBreakdown[];
}

export function isLeetCodeRoadmapProblem(
  problem: Pick<AdvancedProblem, 'platform' | 'sources'>,
): boolean {
  return (
    problem.platform.trim().toLowerCase() === 'leetcode' ||
    problem.sources.some((source) => source.providerId.toLowerCase() === 'leetcode')
  );
}

function extractSlugFromLeetCodeUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }

  const match = url.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Extracts only the LeetCode-backed problems from the multi-platform Advanced DSA
 * roadmap so CSES, Codeforces, and AtCoder task numbers/titles never collide with
 * LeetCode submission imports.
 */
export function extractLeetCodeRoadmapProblems(problems: AdvancedProblem[]): MatchableProblem[] {
  return problems.filter(isLeetCodeRoadmapProblem).map((problem) => {
    const leetCodeSource = problem.sources.find(
      (source) => source.providerId.toLowerCase() === 'leetcode',
    );
    const isPrimaryLeetCode = problem.platform.trim().toLowerCase() === 'leetcode';

    const rawNumber =
      isPrimaryLeetCode && /^\d+$/.test(problem.externalId.trim())
        ? problem.externalId.trim()
        : leetCodeSource && /^\d+$/.test(leetCodeSource.externalId.trim())
          ? leetCodeSource.externalId.trim()
          : null;

    const slug =
      extractSlugFromLeetCodeUrl(leetCodeSource?.url) ??
      extractSlugFromLeetCodeUrl(problem.url) ??
      (leetCodeSource && !/^\d+$/.test(leetCodeSource.externalId.trim())
        ? leetCodeSource.externalId.trim().toLowerCase()
        : problem.slug);

    return {
      id: problem.id,
      slug,
      title: problem.title,
      problemNumber: rawNumber,
    };
  });
}

export function summarizeRoadmapPlatformCoverage(
  problems: Pick<AdvancedProblem, 'platform' | 'sources'>[],
): RoadmapPlatformCoverage {
  let leetCodeCount = 0;
  const otherCounts = new Map<string, number>();

  for (const problem of problems) {
    if (isLeetCodeRoadmapProblem(problem)) {
      leetCodeCount += 1;
      continue;
    }

    const label = problem.platform.trim() || 'Other';
    otherCounts.set(label, (otherCounts.get(label) ?? 0) + 1);
  }

  const otherPlatforms = [...otherCounts.entries()]
    .map(([platform, count]) => ({ platform, count }))
    .sort((a, b) => b.count - a.count || a.platform.localeCompare(b.platform));

  return {
    totalCount: problems.length,
    leetCodeCount,
    nonLeetCodeCount: problems.length - leetCodeCount,
    otherPlatforms,
  };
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
 * Builds an index-backed matcher over LeetCode roadmap problems. Problem numbers,
 * slugs, and exact normalized titles are indexed in priority order.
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
 * Keeps only submissions that match a LeetCode problem in the advanced roadmap,
 * and only the newest submission for each problem.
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
