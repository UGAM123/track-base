import { describe, expect, it } from 'vitest';

import {
  canRevealNextHint,
  clampRevealedHints,
  computeEffectiveHintsUsed,
  evaluatePuzzleAnswer,
  getNextRevealedHintCount,
  getVisibleHints,
  hasRecordedReasoningBeforeSolution,
} from './hints';

describe('logic puzzle hint & answer helpers', () => {
  const sampleHints = [
    'Hint 1: Count outcomes of a balance scale.',
    'Hint 2: Compare 3^k against 8.',
    'Hint 3: Split into groups of 3, 3, and 2.',
  ];

  it('reveals progressive hints one level at a time without exceeding bounds', () => {
    expect(clampRevealedHints(3, -2)).toBe(0);
    expect(clampRevealedHints(3, 9)).toBe(3);

    expect(getVisibleHints(sampleHints, 0)).toEqual([]);
    expect(canRevealNextHint(sampleHints, 0)).toBe(true);

    const step1 = getNextRevealedHintCount(sampleHints, 0);
    expect(step1).toBe(1);
    expect(getVisibleHints(sampleHints, step1)).toEqual([{ level: 1, text: sampleHints[0] }]);

    const step2 = getNextRevealedHintCount(sampleHints, step1);
    expect(step2).toBe(2);

    const step3 = getNextRevealedHintCount(sampleHints, step2);
    expect(step3).toBe(3);
    expect(canRevealNextHint(sampleHints, step3)).toBe(false);
    expect(getNextRevealedHintCount(sampleHints, step3)).toBe(3);
  });

  it('floors effective hints used to at least the number of unlocked progressive hints', () => {
    expect(computeEffectiveHintsUsed(0, 2, 3)).toBe(2);
    expect(computeEffectiveHintsUsed(3, 1, 3)).toBe(3);
    expect(computeEffectiveHintsUsed(-1, 0, 3)).toBe(0);
  });

  it('gates early solution reveal until reasoning or an attempt is recorded', () => {
    expect(hasRecordedReasoningBeforeSolution('', 0)).toBe(false);
    expect(hasRecordedReasoningBeforeSolution('short', 0)).toBe(false);
    expect(
      hasRecordedReasoningBeforeSolution('Weigh 3 against 3 first to get 3 branches.', 0),
    ).toBe(true);
    expect(hasRecordedReasoningBeforeSolution('', 1)).toBe(true);
  });

  it('evaluates submitted answers against canonical and accepted phrases', () => {
    expect(evaluatePuzzleAnswer('   ', 'July 16', ['july 16'])).toBe('empty');
    expect(evaluatePuzzleAnswer('July 16!', 'July 16', ['july 16'])).toBe('matched');
    expect(
      evaluatePuzzleAnswer(
        'The minimum is 17 minutes by pairing 5 and 10.',
        '17 minutes (pair 5 and 10)',
        ['17', '17 minutes'],
      ),
    ).toBe('matched');
    expect(
      evaluatePuzzleAnswer(
        'I matched each prisoner along disjoint cycles so max length is 50.',
        'Cycle-following strategy (~31.18%)',
        ['31.18%'],
      ),
    ).toBe('needs_self_eval');
  });
});
