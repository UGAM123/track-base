import type { ProviderAdapter, ProviderReference } from './types';

function clean(value: string): string {
  return value.trim();
}

export function leetcodeUrl(slug: string): string {
  return `https://leetcode.com/problems/${slug}/`;
}

/**
 * Accepts a full LeetCode URL, a slug, or a numeric problem id. LeetCode's
 * public problem pages are link-only; no private API or credentials are used.
 */
export function parseLeetCodeReference(input: string): ProviderReference | null {
  const value = clean(input);

  if (!value) {
    return null;
  }

  const urlMatch = value.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);

  if (urlMatch) {
    const slug = urlMatch[1].toLowerCase();
    return { providerId: 'leetcode', externalId: slug, url: leetcodeUrl(slug) };
  }

  if (/^\d+$/.test(value)) {
    return { providerId: 'leetcode', externalId: value, url: null };
  }

  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value)) {
    const slug = value.toLowerCase();
    return { providerId: 'leetcode', externalId: slug, url: leetcodeUrl(slug) };
  }

  return null;
}

export function csesUrl(taskId: string): string {
  return `https://cses.fi/problemset/task/${taskId}`;
}

export function parseCsesReference(input: string): ProviderReference | null {
  const value = clean(input);

  if (!value) {
    return null;
  }

  const urlMatch = value.match(/cses\.fi\/problemset\/task\/(\d+)/i);

  if (urlMatch) {
    return { providerId: 'cses', externalId: urlMatch[1], url: csesUrl(urlMatch[1]) };
  }

  if (/^\d+$/.test(value)) {
    return { providerId: 'cses', externalId: value, url: csesUrl(value) };
  }

  return null;
}

export function codeforcesUrl(contestId: string, index: string): string {
  return `https://codeforces.com/problemset/problem/${contestId}/${index.toUpperCase()}`;
}

/**
 * Accepts a Codeforces problem URL, a compact id such as `1082G`, or
 * `1082/G`. Codeforces exposes a documented read-only problemset API.
 */
export function parseCodeforcesReference(input: string): ProviderReference | null {
  const value = clean(input);

  if (!value) {
    return null;
  }

  const urlMatch = value.match(
    /codeforces\.com\/(?:problemset\/problem|contest)\/(\d+)\/(?:problem\/)?([A-Za-z]\d?)/i,
  );

  if (urlMatch) {
    const contestId = urlMatch[1];
    const index = urlMatch[2].toUpperCase();
    return {
      providerId: 'codeforces',
      externalId: `${contestId}${index}`,
      url: codeforcesUrl(contestId, index),
    };
  }

  const compactMatch = value.match(/^(\d{1,6})\s*\/?\s*([A-Za-z]\d?)$/);

  if (compactMatch) {
    const contestId = compactMatch[1];
    const index = compactMatch[2].toUpperCase();
    return {
      providerId: 'codeforces',
      externalId: `${contestId}${index}`,
      url: codeforcesUrl(contestId, index),
    };
  }

  return null;
}

export function atcoderUrl(contestId: string, taskId: string): string {
  return `https://atcoder.jp/contests/${contestId}/tasks/${taskId}`;
}

/**
 * Accepts an AtCoder task URL or a task id such as `abc135_f` or `dp_t`.
 * AtCoder has no official public problemset API, so this adapter is manual and
 * link-based only.
 */
export function parseAtCoderReference(input: string): ProviderReference | null {
  const value = clean(input);

  if (!value) {
    return null;
  }

  const urlMatch = value.match(/atcoder\.jp\/contests\/([a-z0-9_-]+)\/tasks\/([a-z0-9_-]+)/i);

  if (urlMatch) {
    const contestId = urlMatch[1].toLowerCase();
    const taskId = urlMatch[2].toLowerCase();
    return { providerId: 'atcoder', externalId: taskId, url: atcoderUrl(contestId, taskId) };
  }

  if (/^[a-z0-9]+_[a-z0-9]+$/i.test(value)) {
    const taskId = value.toLowerCase();
    const separator = taskId.lastIndexOf('_');
    const contestId = taskId.slice(0, separator);
    return { providerId: 'atcoder', externalId: taskId, url: atcoderUrl(contestId, taskId) };
  }

  const pairMatch = value.match(/^([a-z0-9]+)\/([a-z0-9_]+)$/i);

  if (pairMatch) {
    const contestId = pairMatch[1].toLowerCase();
    const suffix = pairMatch[2].toLowerCase();
    const taskId = suffix.startsWith(`${contestId}_`) ? suffix : `${contestId}_${suffix}`;
    return { providerId: 'atcoder', externalId: taskId, url: atcoderUrl(contestId, taskId) };
  }

  return null;
}

export const providerAdapters: ProviderAdapter[] = [
  {
    id: 'leetcode',
    name: 'LeetCode',
    homepage: 'https://leetcode.com/problemset/',
    capabilities: {
      supportsLinks: true,
      supportsManualEntry: true,
      supportsAutomaticLookup: false,
      requiresUsername: false,
      notes:
        'Problem URLs, slugs, and numeric ids resolve locally. Optional public username sync and manual submission import are available in the LeetCode integration panel.',
    },
    parseReference: parseLeetCodeReference,
  },
  {
    id: 'cses',
    name: 'CSES',
    homepage: 'https://cses.fi/problemset/',
    capabilities: {
      supportsLinks: true,
      supportsManualEntry: true,
      supportsAutomaticLookup: false,
      requiresUsername: false,
      notes:
        'Manual-only tracking and bulk manual import (URLs, task ids, titles, or saved problemset HTML). CSES does not expose a public API.',
    },
    parseReference: parseCsesReference,
  },
  {
    id: 'codeforces',
    name: 'Codeforces',
    homepage: 'https://codeforces.com/problemset',
    capabilities: {
      supportsLinks: true,
      supportsManualEntry: true,
      supportsAutomaticLookup: true,
      requiresUsername: false,
      notes:
        'Official read-only REST API looks up problem metadata and syncs public handle submissions. Manual import stays available offline.',
    },
    parseReference: parseCodeforcesReference,
  },
  {
    id: 'atcoder',
    name: 'AtCoder',
    homepage: 'https://atcoder.jp/contests/',
    capabilities: {
      supportsLinks: true,
      supportsManualEntry: true,
      supportsAutomaticLookup: false,
      requiresUsername: false,
      notes:
        'Supports task URLs/ids locally plus optional public username sync via the community AtCoder Problems index and manual import.',
    },
    parseReference: parseAtCoderReference,
  },
];

export function getProviderAdapter(providerId: string): ProviderAdapter | undefined {
  return providerAdapters.find((adapter) => adapter.id === providerId);
}

/**
 * Tries every adapter so a pasted reference can be recognized without asking
 * the user which platform it came from.
 *
 * Codeforces is probed first: compact ids like `1082G` would otherwise be
 * claimed by LeetCode's permissive slug parser. Bare numeric ids stay
 * LeetCode-first because both LeetCode and CSES use them and LeetCode is the
 * more common default in this library.
 */
export function parseProviderReference(input: string): ProviderReference | null {
  const codeforces = parseCodeforcesReference(input);

  if (codeforces) {
    return codeforces;
  }

  for (const adapter of providerAdapters) {
    if (adapter.id === 'codeforces') {
      continue;
    }

    const reference = adapter.parseReference(input);

    if (reference) {
      return reference;
    }
  }

  return null;
}
