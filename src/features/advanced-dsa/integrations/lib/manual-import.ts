import { normalizeImportSlug } from './matcher';

import type { ExternalSubmission } from '../types';

export interface ManualImportResult {
  submissions: ExternalSubmission[];
  errors: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
  }

  return null;
}

function readText(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

function readDifficulty(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }

  if (isRecord(value)) {
    return readString(value.level, value.name);
  }

  return null;
}

function toIsoDate(value: unknown, fallback: Date): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value > 10_000_000_000 ? value : value * 1000).toISOString();
  }

  if (typeof value === 'string' && value.trim()) {
    const numeric = Number(value);

    if (Number.isFinite(numeric) && value.trim() !== '') {
      return new Date(numeric > 10_000_000_000 ? numeric : numeric * 1000).toISOString();
    }

    const parsed = Date.parse(value);

    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString();
    }
  }

  return fallback.toISOString();
}

function titleFromSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function fromJsonEntry(
  entry: Record<string, unknown>,
  index: number,
  fallbackDate: Date,
): { submission?: ExternalSubmission; error?: string } {
  const title = readText(entry.title, entry.problemTitle, entry.name);
  const number = readString(
    entry.number,
    entry.questionId,
    entry.problemNumber,
    entry.frontendQuestionId,
  );
  const rawSlug = readString(entry.titleSlug, entry.slug, entry.problemSlug, entry.questionSlug);
  const slug = rawSlug
    ? normalizeImportSlug(rawSlug)
    : title
      ? normalizeImportSlug(title)
      : number
        ? `problem-${normalizeImportSlug(number)}`
        : '';

  if (!slug) {
    return {
      error: `Entry ${index + 1} needs a titleSlug, slug, title, or number.`,
    };
  }

  const submittedAt = toIsoDate(
    entry.timestamp ?? entry.submittedAt ?? entry.submitted_at ?? entry.date,
    fallbackDate,
  );
  const externalId =
    readString(entry.id, entry.externalId, entry.submissionId) ?? `${slug}-${submittedAt}`;

  return {
    submission: {
      externalId,
      slug,
      title: title ?? titleFromSlug(slug),
      number,
      difficulty: readDifficulty(entry.difficulty),
      status: readString(entry.statusDisplay, entry.status, entry.outcome) ?? 'Accepted',
      language: readString(entry.lang, entry.language),
      submittedAt,
      raw: entry,
    },
  };
}

function fromLine(
  line: string,
  index: number,
  now: Date,
): { submission?: ExternalSubmission; error?: string } {
  let number: string | null = null;
  let remainder = line.trim();

  const urlMatch = remainder.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);

  if (urlMatch) {
    const slug = normalizeImportSlug(urlMatch[1]);
    return {
      submission: {
        externalId: `manual-${slug}`,
        slug,
        title: titleFromSlug(slug),
        number: null,
        difficulty: null,
        status: 'Accepted',
        language: null,
        submittedAt: now.toISOString(),
        raw: { source: 'manual-url', line },
      },
    };
  }

  const withTitle = remainder.match(/^#?(\d+)[\s.:-]+(.+)$/);

  if (withTitle) {
    number = withTitle[1];
    remainder = withTitle[2].trim();
  } else {
    const numberOnly = remainder.match(/^#?(\d+)$/);

    if (numberOnly) {
      number = numberOnly[1];
      remainder = '';
    }
  }

  const slug = normalizeImportSlug(remainder) || (number ? `problem-${number}` : '');

  if (!slug) {
    return { error: `Line ${index + 1} is empty or cannot be matched to a problem.` };
  }

  return {
    submission: {
      externalId: `manual-${slug}`,
      slug,
      title: remainder || titleFromSlug(slug),
      number,
      difficulty: null,
      status: 'Accepted',
      language: null,
      submittedAt: now.toISOString(),
      raw: { source: 'manual-line', line },
    },
  };
}

/**
 * Accepts either JSON (an array, a `{ submissions: [...] }` object, or a single
 * submission object) or a newline-separated list of LeetCode URLs, slugs, problem
 * titles, or `#number title` pairs. Parsing never touches the network.
 */
export function parseManualImport(input: string, now = new Date()): ManualImportResult {
  const trimmed = input.trim();

  if (!trimmed) {
    return { submissions: [], errors: ['Paste at least one submission.'] };
  }

  const errors: string[] = [];
  const submissions: ExternalSubmission[] = [];
  const looksLikeJson = trimmed.startsWith('[') || trimmed.startsWith('{');

  if (looksLikeJson) {
    let parsed: unknown;

    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        submissions: [],
        errors: ['That looks like JSON but could not be parsed. Check the brackets and quotes.'],
      };
    }

    let entries: unknown[];

    if (Array.isArray(parsed)) {
      entries = parsed;
    } else if (isRecord(parsed) && Array.isArray(parsed.submissions)) {
      entries = parsed.submissions;
    } else if (isRecord(parsed)) {
      entries = [parsed];
    } else {
      return {
        submissions: [],
        errors: ['Expected a JSON array, a submission object, or { "submissions": [...] }.'],
      };
    }

    entries.forEach((entry, index) => {
      if (!isRecord(entry)) {
        errors.push(`Entry ${index + 1} must be an object.`);
        return;
      }

      const result = fromJsonEntry(entry, index, now);

      if (result.submission) {
        submissions.push(result.submission);
      } else if (result.error) {
        errors.push(result.error);
      }
    });
  } else {
    const lines = trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(
        (line) => line && !line.startsWith('//') && !(line.startsWith('#') && !/^#\d/.test(line)),
      );

    lines.forEach((line) => {
      const result = fromLine(line, submissions.length, now);

      if (result.submission) {
        submissions.push(result.submission);
      } else if (result.error) {
        errors.push(result.error);
      }
    });
  }

  const unique = new Map<string, ExternalSubmission>();

  for (const submission of submissions) {
    if (!unique.has(submission.externalId)) {
      unique.set(submission.externalId, submission);
    }
  }

  if (unique.size === 0 && errors.length === 0) {
    errors.push('No submissions were found in that input.');
  }

  return { submissions: [...unique.values()], errors };
}

export function isAcceptedStatus(status: string): boolean {
  const normalized = status.trim().toLowerCase();

  return (
    normalized === 'accepted' ||
    normalized === 'ac' ||
    normalized === 'solved' ||
    normalized.includes('accepted')
  );
}
