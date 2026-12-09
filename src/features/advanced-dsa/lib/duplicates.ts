/**
 * Pure duplicate detection for the advanced problem library.
 *
 * The learning tracker and the advanced tracker must never share a problem.
 * Before adding a curated problem we compare it against the existing catalog
 * using every practical identity signal: platform + external id, slug,
 * normalized title, normalized URL, and an optional normalized statement key
 * for problems that are effectively the same exercise under different names.
 */

export type DuplicateSignal = 'platform-external-id' | 'slug' | 'title' | 'url' | 'statement';

export interface ProblemIdentity {
  platform: string;
  externalId: string;
  slug: string;
  title: string;
  url?: string | null;
  /** Optional stable fingerprint of the problem statement. */
  statementKey?: string | null;
}

export interface DuplicateMatch {
  signal: DuplicateSignal;
  existing: ProblemIdentity;
}

export interface DuplicatePartition<T extends ProblemIdentity> {
  accepted: T[];
  skipped: Array<{ candidate: T; match: DuplicateMatch }>;
}

export function normalizeSlug(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeExternalId(value: string): string {
  return value.trim().toLowerCase();
}

/** Lowercase, strip punctuation and collapse whitespace. */
export function normalizeTitle(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Normalizes a URL so trivial differences (scheme, host casing, trailing
 * slash, query string, fragment) do not hide a duplicate.
 */
export function normalizeUrl(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    const host = url.host.toLowerCase().replace(/^www\./, '');
    const path = url.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${path}`;
  } catch {
    return null;
  }
}

export function normalizeStatementKey(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  return normalizeTitle(value);
}

/**
 * Returns the first duplicate signal that matches, or null when the candidate
 * is distinct. Ordered from strongest to weakest signal for readable reports.
 */
export function findDuplicate(
  candidate: ProblemIdentity,
  existing: ProblemIdentity[],
): DuplicateMatch | null {
  const platform = candidate.platform.trim().toLowerCase();
  const externalId = normalizeExternalId(candidate.externalId);
  const slug = normalizeSlug(candidate.slug);
  const title = normalizeTitle(candidate.title);
  const url = normalizeUrl(candidate.url);
  const statement = normalizeStatementKey(candidate.statementKey);

  for (const entry of existing) {
    if (
      entry.platform.trim().toLowerCase() === platform &&
      normalizeExternalId(entry.externalId) === externalId
    ) {
      return { signal: 'platform-external-id', existing: entry };
    }
  }

  for (const entry of existing) {
    if (normalizeSlug(entry.slug) === slug) {
      return { signal: 'slug', existing: entry };
    }
  }

  for (const entry of existing) {
    if (normalizeTitle(entry.title) === title) {
      return { signal: 'title', existing: entry };
    }
  }

  if (url) {
    for (const entry of existing) {
      if (normalizeUrl(entry.url) === url) {
        return { signal: 'url', existing: entry };
      }
    }
  }

  if (statement) {
    for (const entry of existing) {
      if (normalizeStatementKey(entry.statementKey) === statement) {
        return { signal: 'statement', existing: entry };
      }
    }
  }

  return null;
}

/**
 * Accepts distinct candidates and records every skipped duplicate together with
 * the existing problem that caused the skip. Candidates are also compared
 * against each other so a duplicated row inside the new set cannot pass.
 */
export function partitionDuplicates<T extends ProblemIdentity>(
  candidates: T[],
  existing: ProblemIdentity[],
): DuplicatePartition<T> {
  const accepted: T[] = [];
  const skipped: Array<{ candidate: T; match: DuplicateMatch }> = [];

  for (const candidate of candidates) {
    const match = findDuplicate(candidate, [...existing, ...accepted]);

    if (match) {
      skipped.push({ candidate, match });
    } else {
      accepted.push(candidate);
    }
  }

  return { accepted, skipped };
}

export function describeDuplicateSignal(signal: DuplicateSignal): string {
  switch (signal) {
    case 'platform-external-id':
      return 'same platform and external id';
    case 'slug':
      return 'same slug';
    case 'title':
      return 'same normalized title';
    case 'url':
      return 'same normalized URL';
    case 'statement':
      return 'equivalent statement';
  }
}
