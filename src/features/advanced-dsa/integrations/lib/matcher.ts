import type { AdvancedProblem } from '../../types';
import type { ExternalSubmission } from '../types';

export type ImportMatchConfidence = 'exact' | 'slug' | 'title' | 'manual' | 'none';

export interface MatchableProblem {
  id: string;
  slug: string;
  title: string;
  problemNumber: string | null;
  aliases?: string[];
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
  /** Accepted submissions that did not match any problem for the active provider in the roadmap. */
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

export interface ProviderRoadmapCoverage {
  providerId: string;
  totalCount: number;
  providerCount: number;
  otherCount: number;
  otherPlatforms: RoadmapPlatformBreakdown[];
}

function normalizeProviderKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '-');
}

export function isProviderRoadmapProblem(
  problem: Pick<AdvancedProblem, 'platform' | 'sources'>,
  providerId: string,
): boolean {
  const target = normalizeProviderKey(providerId);

  if (!target) {
    return false;
  }

  return (
    normalizeProviderKey(problem.platform) === target ||
    problem.sources.some((source) => normalizeProviderKey(source.providerId) === target)
  );
}

export function isLeetCodeRoadmapProblem(
  problem: Pick<AdvancedProblem, 'platform' | 'sources'>,
): boolean {
  return isProviderRoadmapProblem(problem, 'leetcode');
}

function extractSlugFromLeetCodeUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }

  const match = url.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);
  return match ? match[1].toLowerCase() : null;
}

function extractCsesTaskIdFromUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }

  const match = url.match(/cses\.fi\/problemset\/task\/(\d+)/i);
  return match ? match[1] : null;
}

function extractCodeforcesCodeFromUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }

  const match = url.match(
    /codeforces\.com\/(?:problemset\/problem|contest)\/(\d+)\/(?:problem\/)?([A-Za-z]\d?)/i,
  );
  return match ? `${match[1]}${match[2].toUpperCase()}` : null;
}

function extractAtCoderTaskFromUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }

  const match = url.match(/atcoder\.jp\/contests\/[a-z0-9_-]+\/tasks\/([a-z0-9_-]+)/i);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Extracts only the problems belonging to `providerId` from the multi-platform
 * Advanced DSA roadmap so task numbers and titles never collide across platforms.
 */
export function extractProviderRoadmapProblems(
  problems: AdvancedProblem[],
  providerId: string,
): MatchableProblem[] {
  const target = normalizeProviderKey(providerId);

  return problems
    .filter((problem) => isProviderRoadmapProblem(problem, target))
    .map((problem) => {
      const source = problem.sources.find(
        (item) => normalizeProviderKey(item.providerId) === target,
      );
      const isPrimary = normalizeProviderKey(problem.platform) === target;
      const primaryExternalId = isPrimary ? problem.externalId.trim() : '';
      const sourceExternalId = source?.externalId.trim() ?? '';

      if (target === 'leetcode') {
        const rawNumber = /^\d+$/.test(primaryExternalId)
          ? primaryExternalId
          : /^\d+$/.test(sourceExternalId)
            ? sourceExternalId
            : null;

        const slug =
          extractSlugFromLeetCodeUrl(source?.url) ??
          extractSlugFromLeetCodeUrl(problem.url) ??
          (sourceExternalId && !/^\d+$/.test(sourceExternalId)
            ? sourceExternalId.toLowerCase()
            : problem.slug);

        return {
          id: problem.id,
          slug,
          title: problem.title,
          problemNumber: rawNumber,
        };
      }

      if (target === 'cses') {
        const taskId =
          (/^\d+$/.test(primaryExternalId) ? primaryExternalId : null) ??
          (/^\d+$/.test(sourceExternalId) ? sourceExternalId : null) ??
          extractCsesTaskIdFromUrl(source?.url) ??
          extractCsesTaskIdFromUrl(problem.url);

        return {
          id: problem.id,
          slug: problem.slug,
          title: problem.title,
          problemNumber: taskId,
          aliases: taskId ? [`cses-${taskId}`] : [],
        };
      }

      if (target === 'codeforces') {
        const codeCandidate = primaryExternalId || sourceExternalId;
        const compactMatch = codeCandidate.match(/^(\d{1,6})\s*\/?\s*([A-Za-z]\d?)$/);
        const problemCode = compactMatch
          ? `${compactMatch[1]}${compactMatch[2].toUpperCase()}`
          : (extractCodeforcesCodeFromUrl(source?.url) ??
            extractCodeforcesCodeFromUrl(problem.url));

        return {
          id: problem.id,
          slug: problem.slug,
          title: problem.title,
          problemNumber: problemCode,
          aliases: problemCode ? [problemCode.toLowerCase()] : [],
        };
      }

      if (target === 'atcoder') {
        const rawTask =
          primaryExternalId.toLowerCase() ||
          sourceExternalId.toLowerCase() ||
          extractAtCoderTaskFromUrl(source?.url) ||
          extractAtCoderTaskFromUrl(problem.url) ||
          null;

        return {
          id: problem.id,
          slug: problem.slug,
          title: problem.title,
          problemNumber: rawTask,
          aliases: rawTask ? [rawTask, normalizeImportSlug(rawTask)] : [],
        };
      }

      const fallbackId = primaryExternalId || sourceExternalId || null;
      return {
        id: problem.id,
        slug: problem.slug,
        title: problem.title,
        problemNumber: fallbackId,
        aliases: fallbackId ? [normalizeImportSlug(fallbackId)] : [],
      };
    });
}

/**
 * Extracts only the LeetCode-backed problems from the multi-platform Advanced DSA
 * roadmap so CSES, Codeforces, and AtCoder task numbers/titles never collide with
 * LeetCode submission imports.
 */
export function extractLeetCodeRoadmapProblems(problems: AdvancedProblem[]): MatchableProblem[] {
  return extractProviderRoadmapProblems(problems, 'leetcode');
}

export function summarizeProviderRoadmapCoverage(
  problems: Pick<AdvancedProblem, 'platform' | 'sources'>[],
  providerId: string,
): ProviderRoadmapCoverage {
  let providerCount = 0;
  const otherCounts = new Map<string, number>();

  for (const problem of problems) {
    if (isProviderRoadmapProblem(problem, providerId)) {
      providerCount += 1;
      continue;
    }

    const label = problem.platform.trim() || 'Other';
    otherCounts.set(label, (otherCounts.get(label) ?? 0) + 1);
  }

  const otherPlatforms = [...otherCounts.entries()]
    .map(([platform, count]) => ({ platform, count }))
    .sort((a, b) => b.count - a.count || a.platform.localeCompare(b.platform));

  return {
    providerId,
    totalCount: problems.length,
    providerCount,
    otherCount: problems.length - providerCount,
    otherPlatforms,
  };
}

export function summarizeRoadmapPlatformCoverage(
  problems: Pick<AdvancedProblem, 'platform' | 'sources'>[],
): RoadmapPlatformCoverage {
  const summary = summarizeProviderRoadmapCoverage(problems, 'leetcode');

  return {
    totalCount: summary.totalCount,
    leetCodeCount: summary.providerCount,
    nonLeetCodeCount: summary.otherCount,
    otherPlatforms: summary.otherPlatforms,
  };
}

export function normalizeImportTitle(value: string): string {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function stripProblemIndexPrefix(value: string): string {
  return value.replace(/^[A-Za-z]\d?\s*[-–—.:]\s+/, '').trim();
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

  if (/^\d+$/.test(trimmed)) {
    return String(Number(trimmed));
  }

  const cfSlashMatch = trimmed.match(/^(\d{1,6})\s*\/\s*([A-Za-z]\d?)$/);

  if (cfSlashMatch) {
    return `${Number(cfSlashMatch[1])}${cfSlashMatch[2].toLowerCase()}`;
  }

  return trimmed.toLowerCase();
}

const NO_MATCH: ProblemMatch = { problemId: null, confidence: 'none' };

/**
 * Builds an index-backed matcher over provider-scoped roadmap problems. Problem
 * numbers/codes, slugs/aliases, and exact normalized titles are indexed in priority order.
 */
export function createProblemMatcher(
  problems: MatchableProblem[],
): (submission: ExternalSubmission) => ProblemMatch {
  const byNumber = new Map<string, string>();
  const bySlug = new Map<string, string>();
  const byTitle = new Map<string, string>();

  for (const problem of problems) {
    const number = normalizeNumber(problem.problemNumber);

    if (number) {
      if (!byNumber.has(number)) {
        byNumber.set(number, problem.id);
      }

      const hyphenNumber = normalizeImportSlug(number);
      if (hyphenNumber && !byNumber.has(hyphenNumber)) {
        byNumber.set(hyphenNumber, problem.id);
      }
    }

    const slugCandidates = [problem.slug, ...(problem.aliases ?? [])];

    for (const candidate of slugCandidates) {
      const normalized = normalizeImportSlug(candidate);

      if (normalized && !bySlug.has(normalized)) {
        bySlug.set(normalized, problem.id);
      }

      const rawLower = candidate.trim().toLowerCase();
      if (rawLower && !bySlug.has(rawLower)) {
        bySlug.set(rawLower, problem.id);
      }
    }

    const title = normalizeImportTitle(problem.title);

    if (title && !byTitle.has(title)) {
      byTitle.set(title, problem.id);
    }
  }

  return (submission) => {
    const number = normalizeNumber(submission.number);

    if (number) {
      const problemId = byNumber.get(number) ?? byNumber.get(normalizeImportSlug(number));

      if (problemId) {
        return { problemId, confidence: 'exact' };
      }
    }

    const rawSlug = submission.slug.trim().toLowerCase();
    const normalizedSlug = normalizeImportSlug(submission.slug);

    if (rawSlug && byNumber.has(rawSlug)) {
      return { problemId: byNumber.get(rawSlug) as string, confidence: 'exact' };
    }

    if (normalizedSlug) {
      const bySlugId = bySlug.get(rawSlug) ?? bySlug.get(normalizedSlug);

      if (bySlugId) {
        return { problemId: bySlugId, confidence: 'slug' };
      }

      if (byNumber.has(normalizedSlug)) {
        return { problemId: byNumber.get(normalizedSlug) as string, confidence: 'exact' };
      }
    }

    const title = normalizeImportTitle(submission.title);

    if (title) {
      const problemId = byTitle.get(title);

      if (problemId) {
        return { problemId, confidence: 'title' };
      }

      const stripped = normalizeImportTitle(stripProblemIndexPrefix(submission.title));

      if (stripped && byTitle.has(stripped)) {
        return { problemId: byTitle.get(stripped) as string, confidence: 'title' };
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
 * Keeps only submissions that match a problem in the provided roadmap subset,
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
