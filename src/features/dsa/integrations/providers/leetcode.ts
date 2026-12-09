import {
  IntegrationProviderError,
  type CodingPlatformProvider,
  type ExternalProfile,
  type ExternalProfileStats,
  type ExternalSubmission,
} from '../types';

import { invokeLeetCodeProxy } from './leetcode-proxy';

/**
 * LeetCode exposes a public GraphQL endpoint, but it is undocumented and not
 * officially supported. Browser requests are routed through the optional
 * `leetcode-proxy` Supabase Edge Function to avoid CORS. The provider treats
 * automatic access as best-effort only:
 *
 *   - requests read public profile/submission data for a saved username
 *   - failures, rate limits, schema changes, or a missing proxy fall back to
 *     the manual import workflow
 *   - no password, cookie, or token is ever requested or stored
 */
export const LEETCODE_PROVIDER_ID = 'leetcode';

interface LeetCodeProfileResponse {
  matchedUser: {
    username: string;
    profile?: {
      realName?: string | null;
      userAvatar?: string | null;
      ranking?: number | null;
    } | null;
    submitStatsGlobal?: {
      acSubmissionNum?: Array<{ difficulty?: string; count?: number }> | null;
    } | null;
  } | null;
}

interface LeetCodeSubmissionResponse {
  recentAcSubmissionList: Array<{
    id?: string | number | null;
    title?: string | null;
    titleSlug?: string | null;
    timestamp?: string | number | null;
    statusDisplay?: string | null;
    lang?: string | null;
  }> | null;
}

function toSafeCount(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

function toIsoTimestamp(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return new Date().toISOString();
  }

  const numeric = typeof value === 'string' ? Number(value) : value;
  const milliseconds = Number.isFinite(numeric)
    ? numeric > 10_000_000_000
      ? numeric
      : numeric * 1000
    : Date.parse(String(value));

  if (!Number.isFinite(milliseconds)) {
    return new Date().toISOString();
  }

  return new Date(milliseconds).toISOString();
}

export function parseLeetCodeProfile(
  data: LeetCodeProfileResponse,
  username: string,
): ExternalProfile | null {
  const user = data.matchedUser;

  if (!user) {
    return null;
  }

  const counts = user.submitStatsGlobal?.acSubmissionNum ?? [];
  const byDifficulty = new Map(
    counts.map((entry) => [(entry.difficulty ?? '').toLowerCase(), toSafeCount(entry.count)]),
  );
  const stats: ExternalProfileStats | null =
    counts.length > 0
      ? {
          totalSolved: byDifficulty.get('all') ?? 0,
          easySolved: byDifficulty.get('easy') ?? 0,
          mediumSolved: byDifficulty.get('medium') ?? 0,
          hardSolved: byDifficulty.get('hard') ?? 0,
          ranking: typeof user.profile?.ranking === 'number' ? user.profile.ranking : null,
        }
      : null;

  return {
    providerId: LEETCODE_PROVIDER_ID,
    username: user.username || username,
    displayName: user.profile?.realName?.trim() || user.username || username,
    avatarUrl: user.profile?.userAvatar ?? null,
    profileUrl: leetCodeProfileUrl(user.username || username),
    stats,
  };
}

export function parseLeetCodeSubmissions(data: LeetCodeSubmissionResponse): ExternalSubmission[] {
  const rows = data.recentAcSubmissionList ?? [];

  return rows.flatMap((row, index) => {
    const slug = row.titleSlug?.trim();

    if (!slug) {
      return [];
    }

    const submittedAt = toIsoTimestamp(row.timestamp);
    const externalId =
      row.id !== null && row.id !== undefined && String(row.id).trim()
        ? String(row.id)
        : `${slug}-${submittedAt}-${index}`;

    return [
      {
        externalId,
        slug,
        title: row.title?.trim() || slug,
        number: null,
        difficulty: null,
        status: row.statusDisplay?.trim() || 'Accepted',
        language: row.lang?.trim() || null,
        submittedAt,
        raw: {
          id: row.id ?? null,
          title: row.title ?? null,
          titleSlug: slug,
          timestamp: row.timestamp ?? null,
          statusDisplay: row.statusDisplay ?? null,
          lang: row.lang ?? null,
        },
      },
    ];
  });
}

export function leetCodeProfileUrl(username: string): string {
  return `https://leetcode.com/u/${encodeURIComponent(username.trim())}/`;
}

function assertUsername(username: string): string {
  const trimmed = username.trim();

  if (!/^[A-Za-z0-9_-]{1,64}$/.test(trimmed)) {
    throw new IntegrationProviderError(
      'not-configured',
      'Enter a valid LeetCode username (letters, numbers, underscores, or hyphens).',
    );
  }

  return trimmed;
}

export const leetCodeProvider: CodingPlatformProvider = {
  id: LEETCODE_PROVIDER_ID,
  name: 'LeetCode',
  description:
    'Associate a public LeetCode username, look up public profile statistics, and import accepted submissions for manual verification.',
  limitations: [
    'Public LeetCode sync returns at most your ~20 most recent accepted submissions (no pagination). Use Manual import with your logged-in LeetCode JSON to backfill older solved problems.',
    'Automatic lookups and syncs go through the optional leetcode-proxy Supabase Edge Function, because browsers cannot call LeetCode directly.',
    'The public LeetCode endpoint is undocumented and may change, rate-limit, or be unavailable.',
    'If the proxy is not deployed or LeetCode is unreachable, manual import always remains available.',
    'Only public accepted submission summaries are imported. Private data and credentials are never requested.',
  ],
  capabilities: {
    profileLookup: true,
    submissionImport: true,
  },
  profileUrl: leetCodeProfileUrl,
  async lookupProfile(username) {
    const safeUsername = assertUsername(username);
    const data = await invokeLeetCodeProxy<LeetCodeProfileResponse>({
      kind: 'profile',
      username: safeUsername,
    });
    const profile = parseLeetCodeProfile(data, safeUsername);

    if (!profile) {
      throw new IntegrationProviderError(
        'not-found',
        `No public LeetCode profile was found for "${safeUsername}".`,
      );
    }

    return profile;
  },
  async fetchSubmissions(username, limit = 50) {
    const safeUsername = assertUsername(username);
    const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const data = await invokeLeetCodeProxy<LeetCodeSubmissionResponse>({
      kind: 'submissions',
      username: safeUsername,
      limit: safeLimit,
    });

    return parseLeetCodeSubmissions(data);
  },
};
