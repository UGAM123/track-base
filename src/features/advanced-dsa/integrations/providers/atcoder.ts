import {
  IntegrationProviderError,
  type CodingPlatformProvider,
  type ExternalProfile,
  type ExternalSubmission,
} from '../types';

export const ATCODER_PROVIDER_ID = 'atcoder';
export const ATCODER_AC_RANK_ENDPOINT = 'https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank';
export const ATCODER_SUBMISSIONS_ENDPOINT =
  'https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions';

interface AtCoderAcRankResponse {
  count?: number | null;
  rank?: number | null;
}

interface AtCoderSubmissionRow {
  id?: number | string | null;
  epoch_second?: number | string | null;
  problem_id?: string | null;
  contest_id?: string | null;
  user_id?: string | null;
  language?: string | null;
  point?: number | null;
  result?: string | null;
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

export function atcoderProfileUrl(username: string): string {
  return `https://atcoder.jp/users/${encodeURIComponent(username.trim())}`;
}

function assertUsername(username: string): string {
  const trimmed = username.trim();

  if (!/^[A-Za-z0-9_]{1,32}$/.test(trimmed)) {
    throw new IntegrationProviderError(
      'not-configured',
      'Enter a valid AtCoder username (letters, numbers, or underscores).',
    );
  }

  return trimmed;
}

export function parseAtCoderProfile(payload: unknown, username: string): ExternalProfile | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null;
  }

  const record = payload as AtCoderAcRankResponse;
  const count =
    typeof record.count === 'number' && Number.isFinite(record.count) && record.count >= 0
      ? record.count
      : null;
  const rank =
    typeof record.rank === 'number' && Number.isFinite(record.rank) && record.rank >= 0
      ? record.rank + 1
      : null;

  if (count === null && rank === null) {
    return null;
  }

  return {
    providerId: ATCODER_PROVIDER_ID,
    username,
    displayName: username,
    avatarUrl: null,
    profileUrl: atcoderProfileUrl(username),
    stats: {
      totalSolved: count ?? 0,
      easySolved: 0,
      mediumSolved: 0,
      hardSolved: 0,
      ranking: rank,
    },
    statItems: [
      { label: 'Accepted tasks', value: count ?? 0 },
      { label: 'Global AC rank', value: rank !== null ? `#${rank}` : '—' },
    ],
  };
}

export function parseAtCoderSubmissions(payload: unknown): ExternalSubmission[] {
  if (!Array.isArray(payload)) {
    return [];
  }

  const mapped = (payload as AtCoderSubmissionRow[]).flatMap((row, index) => {
    const taskId = row.problem_id?.trim().toLowerCase();

    if (!taskId) {
      return [];
    }

    const submittedAt = toIsoTimestamp(row.epoch_second);
    const externalId =
      row.id !== null && row.id !== undefined && String(row.id).trim()
        ? String(row.id)
        : `${taskId}-${submittedAt}-${index}`;
    const rawResult = row.result?.trim() || '';
    const status = rawResult.toUpperCase() === 'AC' ? 'Accepted' : rawResult || 'Submitted';
    const difficulty =
      typeof row.point === 'number' && Number.isFinite(row.point) ? String(row.point) : null;

    return [
      {
        externalId,
        slug: taskId,
        title: row.problem_id?.trim() || taskId,
        number: taskId,
        difficulty,
        status,
        language: row.language?.trim() || null,
        submittedAt,
        raw: {
          id: row.id ?? null,
          problem_id: taskId,
          contest_id: row.contest_id ?? null,
          user_id: row.user_id ?? null,
          language: row.language ?? null,
          point: row.point ?? null,
          result: row.result ?? null,
          epoch_second: row.epoch_second ?? null,
        },
      },
    ];
  });

  mapped.sort((left, right) => right.submittedAt.localeCompare(left.submittedAt));
  return mapped;
}

export async function lookupAtCoderProfileWithFetcher(
  username: string,
  fetcher: typeof fetch = fetch,
): Promise<ExternalProfile> {
  const safeUsername = assertUsername(username);
  const url = `${ATCODER_AC_RANK_ENDPOINT}?user=${encodeURIComponent(safeUsername)}`;

  let response: Response;

  try {
    response = await fetcher(url, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new IntegrationProviderError(
      'network',
      'Could not reach the public AtCoder Problems index. Use manual import if it is offline.',
      true,
    );
  }

  if (response.status === 429) {
    throw new IntegrationProviderError(
      'rate-limited',
      'AtCoder Problems API rate-limited this request. Wait a moment and try again.',
      true,
    );
  }

  if (response.status === 404) {
    throw new IntegrationProviderError(
      'not-found',
      `No public AtCoder submissions were found for "${safeUsername}".`,
    );
  }

  if (!response.ok) {
    throw new IntegrationProviderError(
      'invalid-response',
      `AtCoder Problems API responded with status ${response.status}.`,
      response.status >= 500,
    );
  }

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    throw new IntegrationProviderError(
      'invalid-response',
      'Received an invalid response from the AtCoder Problems API.',
    );
  }

  const profile = parseAtCoderProfile(body, safeUsername);

  if (!profile) {
    throw new IntegrationProviderError(
      'not-found',
      `No public AtCoder profile summary was found for "${safeUsername}".`,
    );
  }

  return profile;
}

export async function fetchAtCoderSubmissionsWithFetcher(
  username: string,
  limit?: number,
  fetcher: typeof fetch = fetch,
): Promise<ExternalSubmission[]> {
  const safeUsername = assertUsername(username);
  const url = `${ATCODER_SUBMISSIONS_ENDPOINT}?user=${encodeURIComponent(safeUsername)}&from_second=0`;

  let response: Response;

  try {
    response = await fetcher(url, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new IntegrationProviderError(
      'network',
      'Could not reach the public AtCoder Problems index. Use manual import instead.',
      true,
    );
  }

  if (response.status === 429) {
    throw new IntegrationProviderError(
      'rate-limited',
      'AtCoder Problems API rate-limited this request. Wait a moment and try again.',
      true,
    );
  }

  if (response.status === 404) {
    throw new IntegrationProviderError(
      'not-found',
      `No public AtCoder submissions were found for "${safeUsername}".`,
    );
  }

  if (!response.ok) {
    throw new IntegrationProviderError(
      'invalid-response',
      `AtCoder Problems API responded with status ${response.status}.`,
      response.status >= 500,
    );
  }

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    throw new IntegrationProviderError(
      'invalid-response',
      'Received an invalid submission list from the AtCoder Problems API.',
    );
  }

  const parsed = parseAtCoderSubmissions(body);

  if (typeof limit === 'number' && Number.isFinite(limit) && limit > 0) {
    return parsed.slice(0, Math.trunc(limit));
  }

  return parsed;
}

export const atCoderProvider: CodingPlatformProvider = {
  id: ATCODER_PROVIDER_ID,
  name: 'AtCoder',
  usernameLabel: 'AtCoder username',
  description:
    'Associate a public AtCoder username, check accepted-task totals, and import AC submissions for the AtCoder problems in the Advanced DSA roadmap.',
  limitations: [
    'AtCoder does not offer an official public REST API; automatic sync reads public submissions from the community AtCoder Problems (Kenkoooo) v3 index.',
    'Newly accepted AtCoder submissions may take a few minutes to appear in the community index.',
    'If the community index is unreachable or delayed, Manual import works immediately offline with AtCoder task URLs or IDs (e.g. abc135_f, dp_t).',
    'Only AtCoder problems in the Advanced DSA roadmap are matched in this tab.',
  ],
  capabilities: {
    profileLookup: true,
    submissionImport: true,
  },
  profileUrl: atcoderProfileUrl,
  lookupProfile(username) {
    return lookupAtCoderProfileWithFetcher(username);
  },
  fetchSubmissions(username, limit) {
    return fetchAtCoderSubmissionsWithFetcher(username, limit);
  },
};
