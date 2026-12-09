/**
 * Pure helpers for progressive hint unlocking, answer verification, and
 * solution reveal gating in the Logic Puzzle Tracker.
 */

export type AnswerEvaluationResult = 'empty' | 'matched' | 'needs_self_eval';

export interface ProgressiveHintItem {
  level: number;
  text: string;
}

export function clampRevealedHints(totalHints: number, revealedCount: number): number {
  if (totalHints <= 0 || !Number.isFinite(revealedCount)) {
    return 0;
  }

  return Math.min(Math.max(Math.trunc(revealedCount), 0), totalHints);
}

export function getVisibleHints(hints: string[], revealedCount: number): ProgressiveHintItem[] {
  const safeCount = clampRevealedHints(hints.length, revealedCount);

  return hints.slice(0, safeCount).map((text, index) => ({
    level: index + 1,
    text,
  }));
}

export function canRevealNextHint(hints: string[], revealedCount: number): boolean {
  return clampRevealedHints(hints.length, revealedCount) < hints.length;
}

export function getNextRevealedHintCount(hints: string[], revealedCount: number): number {
  const current = clampRevealedHints(hints.length, revealedCount);
  return current < hints.length ? current + 1 : current;
}

export function computeEffectiveHintsUsed(
  reportedHintsUsed: number,
  revealedHintsCount: number,
  totalAvailableHints?: number,
): number {
  const normalizedReported = Number.isFinite(reportedHintsUsed)
    ? Math.max(0, Math.trunc(reportedHintsUsed))
    : 0;
  const normalizedRevealed = Number.isFinite(revealedHintsCount)
    ? Math.max(0, Math.trunc(revealedHintsCount))
    : 0;
  const combined = Math.max(normalizedReported, normalizedRevealed);

  if (typeof totalAvailableHints === 'number' && totalAvailableHints >= 0) {
    return Math.min(combined, Math.max(totalAvailableHints, normalizedReported));
  }

  return combined;
}

export function hasRecordedReasoningBeforeSolution(
  reasoningDraft: string,
  attemptCount: number,
): boolean {
  return reasoningDraft.trim().length >= 12 || attemptCount > 0;
}

export function normalizeAnswerText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\s,.;:!?()[\]{}'"`~—–-]+/g, ' ')
    .trim();
}

/**
 * Checks whether a submitted answer matches any accepted answer token/phrase or
 * exact canonical answer. Because logic puzzles often involve free-form proofs,
 * a non-match returns `needs_self_eval` rather than auto-failing the user.
 */
export function evaluatePuzzleAnswer(
  submittedAnswer: string,
  canonicalAnswer: string,
  acceptedAnswers: string[] = [],
): AnswerEvaluationResult {
  const normalizedSubmission = normalizeAnswerText(submittedAnswer);

  if (!normalizedSubmission) {
    return 'empty';
  }

  const normalizedCanonical = normalizeAnswerText(canonicalAnswer);
  if (normalizedCanonical && normalizedSubmission === normalizedCanonical) {
    return 'matched';
  }

  for (const candidate of acceptedAnswers) {
    const normalizedCandidate = normalizeAnswerText(candidate);

    if (!normalizedCandidate) {
      continue;
    }

    if (normalizedSubmission === normalizedCandidate) {
      return 'matched';
    }

    // Multi-word or numeric-phrase match on word boundaries
    const escaped = normalizedCandidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const boundaryPattern = new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`);
    if (boundaryPattern.test(normalizedSubmission)) {
      return 'matched';
    }
  }

  return 'needs_self_eval';
}
