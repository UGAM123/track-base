import {
  IntegrationProviderError,
  type CodingPlatformProvider,
  type ExternalProfile,
  type ExternalSubmission,
} from '../types';

export const CODEFORCES_PROVIDER_ID = 'codeforces';
export const CODEFORCES_USER_INFO_ENDPOINT = 'https://codeforces.com/api/user.info';
export const CODEFORCES_USER_STATUS_ENDPOINT = 'https://codeforces.com/api/user.status';

interface CodeforcesUserRow {
  handle?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  avatar?: string | null;
  titlePhoto?: string | null;
  rank?: string | null;
  maxRank?: string | null;
  rating?: number | null;
  maxRating?: number | null;
}

interface CodeforcesSubmissionRow {
  id?: number | string | null;
  contestId?: number | null;
  creationTimeSeconds?: number | string | null;
  programmingLanguage?: string | null;
  verdict?: string | null;
  problem?: {
    contestId?: number | null;
    index?: string | null;
    name?: string | null;
    rating?: number | null;
    tags?: string[] | null;
  } | null;
}

interface CodeforcesApiEnvelope<T> {
  status?: string;
  comment?: string;
  result?: T;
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

function normalizeAvatarUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();

  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }

  return trimmed;
}

function formatRank(rank: string | null | undefined): string {
  const trimmed = rank?.trim();

  if (!trimmed) {
    return 'Unrated';
  }

  return trimmed
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function codeforcesProfileUrl(handle: string): string {
  return `https://codeforces.com/profile/${encodeURIComponent(handle.trim())}`;
}

function assertHandle(handle: string): string {
  const trimmed = handle.trim();

  if (!/^[A-Za-z0-9_.-]{1,64}$/.test(trimmed)) {
    throw new IntegrationProviderError(
      'not-configured',
      'Enter a valid Codeforces handle (letters, numbers, underscores, hyphens, or dots).',
    );
  }

  return trimmed;
}

export function parseCodeforcesProfile(
  payload: unknown,
  fallbackHandle: string,
): ExternalProfile | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  const envelope = payload as CodeforcesApiEnvelope<CodeforcesUserRow[]>;

  if (envelope.status !== 'OK' || !Array.isArray(envelope.result) || envelope.result.length === 0) {
    return null;
  }

  const user = envelope.result[0];

  if (!user) {
    return null;
  }

  const handle = user.handle?.trim() || fallbackHandle;
  const fullName = [user.firstName?.trim(), user.lastName?.trim()].filter(Boolean).join(' ');
  const rating =
    typeof user.rating === 'number' && Number.isFinite(user.rating) ? user.rating : null;
  const maxRating =
    typeof user.maxRating === 'number' && Number.isFinite(user.maxRating) ? user.maxRating : null;

  return {
    providerId: CODEFORCES_PROVIDER_ID,
    username: handle,
    displayName: fullName || handle,
    avatarUrl: normalizeAvatarUrl(user.titlePhoto ?? user.avatar),
    profileUrl: codeforcesProfileUrl(handle),
    stats: null,
    statItems: [
      { label: 'Rating', value: rating ?? 'Unrated' },
      { label: 'Max rating', value: maxRating ?? '—' },
      { label: 'Rank', value: formatRank(user.rank) },
      { label: 'Max rank', value: user.maxRank ? formatRank(user.maxRank) : '—' },
    ],
  };
}

export function parseCodeforcesSubmissions(payload: unknown): ExternalSubmission[] {
  if (!payload || typeof payload !== 'object') {
    return [];
  }

  const envelope = payload as CodeforcesApiEnvelope<CodeforcesSubmissionRow[]>;

  if (envelope.status !== 'OK' || !Array.isArray(envelope.result)) {
    return [];
  }

  return envelope.result.flatMap((row, index) => {
    const contestId = row.problem?.contestId ?? row.contestId;
    const problemIndex = row.problem?.index?.trim();

    if (typeof contestId !== 'number' || !Number.isFinite(contestId) || !problemIndex) {
      return [];
    }

    const problemCode = `${contestId}${problemIndex.toUpperCase()}`;
    const submittedAt = toIsoTimestamp(row.creationTimeSeconds);
    const externalId =
      row.id !== null && row.id !== undefined && String(row.id).trim()
        ? String(row.id)
        : `${problemCode.toLowerCase()}-${submittedAt}-${index}`;
    const rawVerdict = row.verdict?.trim() || '';
    const status = rawVerdict.toUpperCase() === 'OK' ? 'Accepted' : rawVerdict || 'Submitted';
    const difficulty =
      typeof row.problem?.rating === 'number' && Number.isFinite(row.problem.rating)
        ? String(row.problem.rating)
        : null;

    return [
      {
        externalId,
        slug: problemCode.toLowerCase(),
        title: row.problem?.name?.trim() || problemCode,
        number: problemCode,
        difficulty,
        status,
        language: row.programmingLanguage?.trim() || null,
        submittedAt,
        raw: {
          id: row.id ?? null,
          contestId,
          index: problemIndex.toUpperCase(),
          name: row.problem?.name ?? null,
          rating: row.problem?.rating ?? null,
          verdict: row.verdict ?? null,
          programmingLanguage: row.programmingLanguage ?? null,
          creationTimeSeconds: row.creationTimeSeconds ?? null,
        },
      },
    ];
  });
}

async function invokeCodeforcesApi<T>(
  url: string,
  handle: string,
  fetcher: typeof fetch = fetch,
): Promise<CodeforcesApiEnvelope<T>> {
  let response: Response;

  try {
    response = await fetcher(url, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new IntegrationProviderError(
      'network',
      'Could not reach the official Codeforces API. Use manual import if you are offline.',
      true,
    );
  }

  let body: CodeforcesApiEnvelope<T> | null;

  try {
    body = (await response.json()) as CodeforcesApiEnvelope<T>;
  } catch {
    body = null;
  }

  const comment = body?.comment?.trim() ?? '';

  if (
    response.status === 429 ||
    /limit exceeded/i.test(comment) ||
    /too many requests/i.test(comment)
  ) {
    throw new IntegrationProviderError(
      'rate-limited',
      'Codeforces rate-limited this request. Wait a few seconds and try again.',
      true,
    );
  }

  if (response.status === 404 || /not found/i.test(comment)) {
    throw new IntegrationProviderError(
      'not-found',
      `No public Codeforces profile was found for "${handle}".`,
    );
  }

  if (!response.ok || !body || body.status !== 'OK') {
    throw new IntegrationProviderError(
      'invalid-response',
      comment || `Codeforces API responded with status ${response.status}.`,
      response.status >= 500,
    );
  }

  return body;
}

export async function lookupCodeforcesProfileWithFetcher(
  handle: string,
  fetcher: typeof fetch = fetch,
): Promise<ExternalProfile> {
  const safeHandle = assertHandle(handle);
  const url = `${CODEFORCES_USER_INFO_ENDPOINT}?handles=${encodeURIComponent(safeHandle)}`;
  const body = await invokeCodeforcesApi<CodeforcesUserRow[]>(url, safeHandle, fetcher);
  const profile = parseCodeforcesProfile(body, safeHandle);

  if (!profile) {
    throw new IntegrationProviderError(
      'not-found',
      `No public Codeforces profile was found for "${safeHandle}".`,
    );
  }

  return profile;
}

export async function fetchCodeforcesSubmissionsWithFetcher(
  handle: string,
  limit = 1000,
  fetcher: typeof fetch = fetch,
): Promise<ExternalSubmission[]> {
  const safeHandle = assertHandle(handle);
  const safeCount = Math.min(Math.max(Math.trunc(limit), 1), 2000);
  const url = `${CODEFORCES_USER_STATUS_ENDPOINT}?handle=${encodeURIComponent(safeHandle)}&from=1&count=${safeCount}`;
  const body = await invokeCodeforcesApi<CodeforcesSubmissionRow[]>(url, safeHandle, fetcher);

  return parseCodeforcesSubmissions(body);
}

export const codeforcesProvider: CodingPlatformProvider = {
  id: CODEFORCES_PROVIDER_ID,
  name: 'Codeforces',
  usernameLabel: 'Codeforces handle',
  description:
    'Associate a public Codeforces handle, inspect rating metadata, and import accepted submissions (verdict OK) for the Codeforces problems in the Advanced DSA roadmap.',
  limitations: [
    'Reads directly from the official read-only Codeforces REST API (user.info and user.status). No Edge Function proxy or credentials are needed.',
    'Codeforces enforces a public API rate limit (roughly 1 request every 2 seconds per IP).',
    'Sync checks up to your 1,000 most recent Codeforces submissions; older solves can always be added via Manual import.',
    'Only Codeforces problems in the Advanced DSA roadmap are matched in this tab.',
  ],
  capabilities: {
    profileLookup: true,
    submissionImport: true,
  },
  profileUrl: codeforcesProfileUrl,
  lookupProfile(username) {
    return lookupCodeforcesProfileWithFetcher(username);
  },
  fetchSubmissions(username, limit = 1000) {
    return fetchCodeforcesSubmissionsWithFetcher(username, limit);
  },
};
