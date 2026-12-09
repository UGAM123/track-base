import { normalizeImportSlug } from './matcher';

import type { ExternalSubmission } from '../types';

export interface ManualImportResult {
  submissions: ExternalSubmission[];
  errors: string[];
}

export interface ParseManualImportOptions {
  now?: Date;
  providerId?: string;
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

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  if (isRecord(value)) {
    if (value.level === 1 || value.level === '1') return 'Easy';
    if (value.level === 2 || value.level === '2') return 'Medium';
    if (value.level === 3 || value.level === '3') return 'Hard';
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

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractCodeforcesCode(entry: Record<string, unknown>): {
  code: string | null;
  title: string | null;
  rating: string | null;
} {
  const nestedProblem = isRecord(entry.problem) ? entry.problem : null;
  const contestId = readString(nestedProblem?.contestId, entry.contestId);
  const index = readText(nestedProblem?.index, entry.problemIndex, entry.index);

  if (contestId && /^\d+$/.test(contestId) && index && /^[A-Za-z]\d?$/.test(index)) {
    return {
      code: `${contestId}${index.toUpperCase()}`,
      title: readText(nestedProblem?.name),
      rating: readDifficulty(nestedProblem?.rating),
    };
  }

  return {
    code: null,
    title: readText(nestedProblem?.name),
    rating: readDifficulty(nestedProblem?.rating),
  };
}

function normalizeJsonStatus(rawStatus: string | null): string {
  if (!rawStatus) {
    return 'Accepted';
  }

  const upper = rawStatus.trim().toUpperCase();

  if (upper === 'OK' || upper === 'AC' || upper === 'FULL') {
    return 'Accepted';
  }

  return rawStatus;
}

function fromJsonEntry(
  entry: Record<string, unknown>,
  index: number,
  fallbackDate: Date,
): { submission?: ExternalSubmission; error?: string } {
  const cf = extractCodeforcesCode(entry);
  const atCoderTaskId = readText(entry.problem_id, entry.taskId, entry.task_id);
  const csesTaskId = readString(entry.csesId, entry.csesTaskId);

  const title = readText(entry.title, entry.problemTitle, entry.name, cf.title);
  const number =
    cf.code ??
    (atCoderTaskId ? atCoderTaskId.toLowerCase() : null) ??
    csesTaskId ??
    readString(entry.number, entry.questionId, entry.problemNumber, entry.frontendQuestionId);
  const rawSlug = readString(
    entry.titleSlug,
    entry.slug,
    entry.problemSlug,
    entry.questionSlug,
    atCoderTaskId,
    cf.code,
  );
  const slug = rawSlug
    ? atCoderTaskId && rawSlug === atCoderTaskId
      ? atCoderTaskId.toLowerCase()
      : normalizeImportSlug(rawSlug)
    : title
      ? normalizeImportSlug(title)
      : number
        ? `problem-${normalizeImportSlug(number)}`
        : '';

  if (!slug) {
    return {
      error: `Entry ${index + 1} needs a titleSlug, slug, problem_id, contestId+index, title, or number.`,
    };
  }

  const submittedAt = toIsoDate(
    entry.timestamp ??
      entry.creationTimeSeconds ??
      entry.epoch_second ??
      entry.submittedAt ??
      entry.submitted_at ??
      entry.date,
    fallbackDate,
  );
  const externalId =
    readString(entry.id, entry.externalId, entry.submissionId) ?? `${slug}-${submittedAt}`;
  const rawStatus = readString(
    entry.statusDisplay,
    entry.status,
    entry.verdict,
    entry.result,
    entry.outcome,
  );

  return {
    submission: {
      externalId,
      slug,
      title: title ?? number ?? titleFromSlug(slug),
      number,
      difficulty: readDifficulty(entry.difficulty ?? entry.point) ?? cf.rating,
      status: normalizeJsonStatus(rawStatus),
      language: readString(entry.lang, entry.language, entry.programmingLanguage),
      submittedAt,
      raw: entry,
    },
  };
}

function parseCsesHtml(input: string, now: Date): ManualImportResult | null {
  if (!/<[a-z][\s\S]*>/i.test(input) || !/\/problemset\/task\/\d+/i.test(input)) {
    return null;
  }

  const submissions: ExternalSubmission[] = [];
  const hasTaskScoreMarkers = /task-score/i.test(input);

  if (hasTaskScoreMarkers) {
    const taskBlockPattern = /<li\b[^>]*class="[^"]*\btask\b[^"]*"[^>]*>([\s\S]*?)<\/li>/gi;
    let blockMatch = taskBlockPattern.exec(input);

    while (blockMatch !== null) {
      const block = blockMatch[1] ?? '';
      const isFullScore = /class="[^"]*\btask-score\b[^"]*\bfull\b[^"]*"/i.test(block);

      if (isFullScore) {
        const linkMatch = block.match(
          /<a\b[^>]*href="[^"]*\/problemset\/task\/(\d+)\/?"[^>]*>([\s\S]*?)<\/a>/i,
        );

        if (linkMatch) {
          const taskId = linkMatch[1];
          const rawTitle = decodeBasicHtmlEntities(linkMatch[2].replace(/<[^>]+>/g, ''));
          submissions.push({
            externalId: `manual-cses-${taskId}`,
            slug: rawTitle ? normalizeImportSlug(rawTitle) : `cses-${taskId}`,
            title: rawTitle || `CSES Task ${taskId}`,
            number: taskId,
            difficulty: null,
            status: 'Accepted',
            language: null,
            submittedAt: now.toISOString(),
            raw: { source: 'manual-cses-html', taskId },
          });
        }
      }

      blockMatch = taskBlockPattern.exec(input);
    }

    if (submissions.length === 0) {
      return {
        submissions: [],
        errors: [
          'No solved CSES tasks (marked full score) were found in the pasted HTML. Make sure you copy the HTML while logged into CSES, or paste solved task URLs/IDs directly.',
        ],
      };
    }

    return { submissions, errors: [] };
  }

  const anchorPattern = /<a\b[^>]*href="[^"]*\/problemset\/task\/(\d+)\/?"[^>]*>([\s\S]*?)<\/a>/gi;
  let anchorMatch = anchorPattern.exec(input);

  while (anchorMatch !== null) {
    const taskId = anchorMatch[1];
    const rawTitle = decodeBasicHtmlEntities(anchorMatch[2].replace(/<[^>]+>/g, ''));
    submissions.push({
      externalId: `manual-cses-${taskId}`,
      slug: rawTitle ? normalizeImportSlug(rawTitle) : `cses-${taskId}`,
      title: rawTitle || `CSES Task ${taskId}`,
      number: taskId,
      difficulty: null,
      status: 'Accepted',
      language: null,
      submittedAt: now.toISOString(),
      raw: { source: 'manual-cses-html-links', taskId },
    });
    anchorMatch = anchorPattern.exec(input);
  }

  return submissions.length > 0 ? { submissions, errors: [] } : null;
}

function fromLine(
  line: string,
  index: number,
  now: Date,
  providerId?: string,
): { submission?: ExternalSubmission; error?: string } {
  let number: string | null = null;
  let remainder = line.trim();

  const leetCodeUrlMatch = remainder.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i);

  if (leetCodeUrlMatch) {
    const slug = normalizeImportSlug(leetCodeUrlMatch[1]);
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

  const csesUrlMatch = remainder.match(/cses\.fi\/problemset\/task\/(\d+)/i);

  if (csesUrlMatch) {
    const taskId = csesUrlMatch[1];
    return {
      submission: {
        externalId: `manual-cses-${taskId}`,
        slug: `cses-${taskId}`,
        title: `CSES Task ${taskId}`,
        number: taskId,
        difficulty: null,
        status: 'Accepted',
        language: null,
        submittedAt: now.toISOString(),
        raw: { source: 'manual-cses-url', line },
      },
    };
  }

  const codeforcesUrlMatch = remainder.match(
    /codeforces\.com\/(?:problemset\/problem|contest)\/(\d+)\/(?:problem\/)?([A-Za-z]\d?)/i,
  );

  if (codeforcesUrlMatch) {
    const code = `${codeforcesUrlMatch[1]}${codeforcesUrlMatch[2].toUpperCase()}`;
    return {
      submission: {
        externalId: `manual-cf-${code.toLowerCase()}`,
        slug: code.toLowerCase(),
        title: code,
        number: code,
        difficulty: null,
        status: 'Accepted',
        language: null,
        submittedAt: now.toISOString(),
        raw: { source: 'manual-codeforces-url', line },
      },
    };
  }

  const atCoderUrlMatch = remainder.match(
    /atcoder\.jp\/contests\/[a-z0-9_-]+\/tasks\/([a-z0-9_-]+)/i,
  );

  if (atCoderUrlMatch) {
    const taskId = atCoderUrlMatch[1].toLowerCase();
    return {
      submission: {
        externalId: `manual-atcoder-${taskId}`,
        slug: taskId,
        title: taskId,
        number: taskId,
        difficulty: null,
        status: 'Accepted',
        language: null,
        submittedAt: now.toISOString(),
        raw: { source: 'manual-atcoder-url', line },
      },
    };
  }

  const atCoderPairMatch =
    providerId === 'atcoder' ? remainder.match(/^([a-z0-9]+)\/([a-z0-9_]+)$/i) : null;

  if (atCoderPairMatch) {
    const contestId = atCoderPairMatch[1].toLowerCase();
    const suffix = atCoderPairMatch[2].toLowerCase();
    const taskId = suffix.startsWith(`${contestId}_`) ? suffix : `${contestId}_${suffix}`;
    return {
      submission: {
        externalId: `manual-atcoder-${taskId}`,
        slug: taskId,
        title: taskId,
        number: taskId,
        difficulty: null,
        status: 'Accepted',
        language: null,
        submittedAt: now.toISOString(),
        raw: { source: 'manual-atcoder-pair', line },
      },
    };
  }

  const atCoderTaskMatch = remainder.match(
    /^([a-z0-9]+_[a-z0-9]+)(?:(?:\s+[-–—:]\s+|\s+|[.:]\s*)(.+))?$/i,
  );

  if (atCoderTaskMatch) {
    const taskId = atCoderTaskMatch[1].toLowerCase();
    const taskTitle = atCoderTaskMatch[2]?.trim() || taskId;
    return {
      submission: {
        externalId: `manual-atcoder-${taskId}`,
        slug: taskId,
        title: taskTitle,
        number: taskId,
        difficulty: null,
        status: 'Accepted',
        language: null,
        submittedAt: now.toISOString(),
        raw: { source: 'manual-atcoder-id', line },
      },
    };
  }

  const codeforcesCompactMatch = remainder.match(
    /^#?(\d{1,6})\s*\/?\s*([A-Za-z]\d?)(?:(?:\s+[-–—:]\s+|\s+|[.:]\s+)(.+))?$/,
  );

  if (codeforcesCompactMatch) {
    const code = `${codeforcesCompactMatch[1]}${codeforcesCompactMatch[2].toUpperCase()}`;
    const problemTitle = codeforcesCompactMatch[3]?.trim() || code;
    return {
      submission: {
        externalId: `manual-cf-${code.toLowerCase()}`,
        slug: code.toLowerCase(),
        title: problemTitle,
        number: code,
        difficulty: null,
        status: 'Accepted',
        language: null,
        submittedAt: now.toISOString(),
        raw: { source: 'manual-codeforces-id', line },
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

function resolveOptions(nowOrOptions?: Date | ParseManualImportOptions): {
  now: Date;
  providerId?: string;
} {
  if (nowOrOptions instanceof Date) {
    return { now: nowOrOptions };
  }

  return {
    now: nowOrOptions?.now ?? new Date(),
    providerId: nowOrOptions?.providerId,
  };
}

/**
 * Accepts JSON (an array, `{ submissions: [...] }`, a Codeforces `{ result: [...] }`
 * envelope, or a single submission object), saved CSES problemset HTML, or a
 * newline-separated list of LeetCode/CSES/Codeforces/AtCoder URLs, IDs, slugs,
 * or problem titles. Parsing never touches the network.
 */
export function parseManualImport(
  input: string,
  nowOrOptions?: Date | ParseManualImportOptions,
): ManualImportResult {
  const { now, providerId } = resolveOptions(nowOrOptions);
  const trimmed = input.trim();

  if (!trimmed) {
    return { submissions: [], errors: ['Paste at least one submission.'] };
  }

  const csesHtmlResult = parseCsesHtml(trimmed, now);

  if (csesHtmlResult) {
    const uniqueHtml = new Map<string, ExternalSubmission>();
    for (const item of csesHtmlResult.submissions) {
      if (!uniqueHtml.has(item.externalId)) {
        uniqueHtml.set(item.externalId, item);
      }
    }
    return { submissions: [...uniqueHtml.values()], errors: csesHtmlResult.errors };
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

    if (isRecord(parsed) && Array.isArray(parsed.stat_status_pairs)) {
      const acEntries = parsed.stat_status_pairs.flatMap((pair) => {
        if (!isRecord(pair)) {
          return [];
        }

        const pairStatus = typeof pair.status === 'string' ? pair.status.trim().toLowerCase() : '';
        if (pairStatus !== 'ac') {
          return [];
        }

        const stat = isRecord(pair.stat) ? pair.stat : null;
        return [
          {
            titleSlug: stat?.question__title_slug ?? pair.titleSlug ?? pair.slug,
            title: stat?.question__title ?? pair.title,
            frontendQuestionId: stat?.frontend_question_id ?? stat?.question_id,
            difficulty: pair.difficulty,
            status: 'Accepted',
          },
        ];
      });

      if (acEntries.length === 0) {
        return {
          submissions: [],
          errors: [
            'No solved problems ("status": "ac") were found in that LeetCode JSON. Sign in to leetcode.com in the same browser before opening leetcode.com/api/problems/all/.',
          ],
        };
      }

      entries = acEntries;
    } else if (Array.isArray(parsed)) {
      entries = parsed;
    } else if (isRecord(parsed) && Array.isArray(parsed.submissions)) {
      entries = parsed.submissions;
    } else if (isRecord(parsed) && Array.isArray(parsed.result)) {
      entries = parsed.result;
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
      const result = fromLine(line, submissions.length, now, providerId);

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
    normalized === 'ok' ||
    normalized === 'solved' ||
    normalized === 'full' ||
    normalized.includes('accepted')
  );
}
