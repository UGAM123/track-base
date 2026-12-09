import { codeforcesUrl } from './providers';

import type { ProviderProblem } from './types';

export const CODEFORCES_PROBLEMSET_ENDPOINT = 'https://codeforces.com/api/problemset.problems';

interface CodeforcesProblemRow {
  contestId?: number;
  index?: string;
  name?: string;
  rating?: number;
  tags?: string[];
}

interface CodeforcesProblemsetResponse {
  status?: string;
  result?: {
    problems?: CodeforcesProblemRow[];
  };
}

/**
 * Maps a Codeforces problemset payload into the provider-neutral shape used by
 * the advanced module. Kept pure so it can be tested without network access.
 */
export function mapCodeforcesProblemset(payload: unknown): ProviderProblem[] {
  if (!payload || typeof payload !== 'object') {
    return [];
  }

  const response = payload as CodeforcesProblemsetResponse;

  if (response.status !== 'OK') {
    return [];
  }

  const problems = response.result?.problems ?? [];
  const mapped: ProviderProblem[] = [];

  for (const problem of problems) {
    if (
      typeof problem.contestId !== 'number' ||
      typeof problem.index !== 'string' ||
      typeof problem.name !== 'string'
    ) {
      continue;
    }

    mapped.push({
      providerId: 'codeforces',
      externalId: `${problem.contestId}${problem.index.toUpperCase()}`,
      title: problem.name,
      url: codeforcesUrl(String(problem.contestId), problem.index),
      rating: problem.rating ?? null,
      tags: problem.tags ?? [],
    });
  }

  return mapped;
}

/**
 * Optional, best-effort read of the official Codeforces problemset API. The
 * module works fully offline; callers must treat failures as non-fatal.
 */
export async function fetchCodeforcesProblems(
  fetcher: typeof fetch = fetch,
): Promise<ProviderProblem[]> {
  const response = await fetcher(CODEFORCES_PROBLEMSET_ENDPOINT, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Codeforces API responded with ${response.status}.`);
  }

  return mapCodeforcesProblemset(await response.json());
}
