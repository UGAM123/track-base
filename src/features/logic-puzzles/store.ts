import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errors';

import {
  completeLogicPuzzleRevision,
  createCustomCategory,
  createCustomPuzzle,
  createLogicPuzzleAttempt,
  deleteCustomCategory,
  deleteCustomPuzzle,
  getLogicPuzzleSnapshot,
  rescheduleLogicPuzzleRevision,
  saveLogicPuzzleScheduledRevision,
  skipLogicPuzzleScheduledRevision,
  updateLogicPuzzleRevisionSettings,
  upsertLogicPuzzleProgress,
} from './api';
import { computeEffectiveHintsUsed, getNextRevealedHintCount } from './lib/hints';
import { createDefaultPuzzleProgress } from './lib/progress';
import {
  DEFAULT_REVISION_INTERVALS,
  planFirstRevision,
  planNextRevision,
  validateRevisionIntervals,
} from './lib/revision-schedule';

import type { LogicPuzzleSnapshot } from './api';
import type { RevisionPlan } from './lib/revision-schedule';
import type {
  LogicPuzzle,
  LogicPuzzleAttempt,
  LogicPuzzleAttemptInput,
  LogicPuzzleAttemptOutcome,
  LogicPuzzleCategory,
  LogicPuzzleCategoryInput,
  LogicPuzzleCreateInput,
  LogicPuzzleProgress,
  LogicPuzzleProgressPatch,
  LogicPuzzleRevision,
  LogicPuzzleRevisionOutcome,
  LogicPuzzleSettings,
  LogicPuzzleStatus,
} from './types';

type LogicLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface LogicPuzzleState {
  status: LogicLoadStatus;
  trackerId: string | null;
  categories: LogicPuzzleCategory[];
  puzzles: LogicPuzzle[];
  progress: Map<string, LogicPuzzleProgress>;
  attempts: LogicPuzzleAttempt[];
  revisions: LogicPuzzleRevision[];
  settings: LogicPuzzleSettings;
  error: string | null;
  load: (trackerId: string, options?: { force?: boolean }) => Promise<void>;
  reload: () => Promise<void>;
  updateStatus: (puzzleId: string, status: LogicPuzzleStatus) => Promise<void>;
  saveWorkspaceDraft: (puzzleId: string, patch: LogicPuzzleProgressPatch) => Promise<void>;
  revealNextHint: (puzzleId: string) => Promise<number>;
  markSolutionRevealed: (puzzleId: string) => Promise<void>;
  recordAttempt: (puzzleId: string, input: LogicPuzzleAttemptInput) => Promise<void>;
  addCustomCategory: (input: LogicPuzzleCategoryInput) => Promise<void>;
  removeCustomCategory: (categoryId: string) => Promise<void>;
  addCustomPuzzle: (input: LogicPuzzleCreateInput) => Promise<void>;
  removeCustomPuzzle: (puzzleId: string) => Promise<void>;
  scheduleRevision: (
    puzzleId: string,
    dueAt: string,
    intervalDays: number,
    intervalIndex: number,
  ) => Promise<void>;
  completeRevision: (
    revision: LogicPuzzleRevision,
    outcome: LogicPuzzleRevisionOutcome,
    notes: string,
  ) => Promise<RevisionPlan | null>;
  rescheduleRevision: (revisionId: string, dueAt: string, intervalIndex: number) => Promise<void>;
  saveSettings: (intervals: number[]) => Promise<void>;
  reset: () => void;
}

const initialState = {
  status: 'idle' as LogicLoadStatus,
  trackerId: null as string | null,
  categories: [] as LogicPuzzleCategory[],
  puzzles: [] as LogicPuzzle[],
  progress: new Map<string, LogicPuzzleProgress>(),
  attempts: [] as LogicPuzzleAttempt[],
  revisions: [] as LogicPuzzleRevision[],
  settings: { revisionIntervals: DEFAULT_REVISION_INTERVALS } as LogicPuzzleSettings,
  error: null as string | null,
};

function toSnapshotState(snapshot: LogicPuzzleSnapshot) {
  return {
    categories: snapshot.categories,
    puzzles: snapshot.puzzles,
    progress: new Map(snapshot.progress.map((entry) => [entry.puzzleId, entry])),
    attempts: snapshot.attempts,
    revisions: snapshot.revisions,
    settings: snapshot.settings,
  };
}

function quickStatusAttemptInput(
  outcome: LogicPuzzleAttemptOutcome,
  existing?: LogicPuzzleProgress,
): LogicPuzzleAttemptInput {
  const hintsUsed = computeEffectiveHintsUsed(
    existing?.hintsUsed ?? 0,
    existing?.hintsRevealed ?? 0,
  );

  return {
    outcome,
    reasoning: existing?.reasoningDraft ?? '',
    submittedAnswer: existing?.submittedAnswer ?? '',
    isCorrect: outcome === 'solved' ? (existing?.isCorrect ?? true) : (existing?.isCorrect ?? null),
    hintsUsed,
    timeSpentMinutes: existing?.timeSpentMinutes ?? null,
    solvedIndependently:
      outcome === 'solved' && hintsUsed === 0 && !(existing?.solutionRevealed ?? false),
    notes: existing?.notes ?? '',
  };
}

export const useLogicPuzzleStore = create<LogicPuzzleState>()((set, get) => {
  async function refreshSnapshot(trackerId: string) {
    const snapshot = await getLogicPuzzleSnapshot(trackerId);
    set(toSnapshotState(snapshot));
  }

  return {
    ...initialState,

    load: async (trackerId, options) => {
      const state = get();

      if (state.status === 'loading') {
        return;
      }

      if (state.status === 'ready' && state.trackerId === trackerId && !options?.force) {
        return;
      }

      const resetUserState = state.trackerId !== trackerId;

      set({
        status: 'loading',
        trackerId,
        error: null,
        ...(resetUserState
          ? {
              categories: [],
              puzzles: [],
              progress: new Map<string, LogicPuzzleProgress>(),
              attempts: [],
              revisions: [],
              settings: { revisionIntervals: DEFAULT_REVISION_INTERVALS },
            }
          : {}),
      });

      try {
        const snapshot = await getLogicPuzzleSnapshot(trackerId);

        set({
          status: 'ready',
          ...toSnapshotState(snapshot),
          error: null,
        });
      } catch (error) {
        set({
          status: 'error',
          error: getErrorMessage(error, 'Could not load your Logic Puzzle Tracker data.'),
        });
      }
    },

    reload: async () => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        return;
      }

      await get().load(trackerId, { force: true });
    },

    updateStatus: async (puzzleId, status) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before updating progress.');
      }

      if (status === 'not_started') {
        await skipLogicPuzzleScheduledRevision(trackerId, puzzleId);
        await upsertLogicPuzzleProgress(trackerId, puzzleId, {
          status: 'not_started',
          solvedAt: null,
          lastAttemptedAt: null,
        });
        await refreshSnapshot(trackerId);
        return;
      }

      const now = new Date().toISOString();
      const current = get().progress.get(puzzleId);
      const solvedAt =
        status === 'solved' ? (current?.solvedAt ?? now) : (current?.solvedAt ?? null);
      const attemptInput = quickStatusAttemptInput(status, current);

      await upsertLogicPuzzleProgress(trackerId, puzzleId, {
        status,
        hintsUsed: attemptInput.hintsUsed,
        solvedIndependently: attemptInput.solvedIndependently,
        lastAttemptedAt: now,
        solvedAt,
      });
      await createLogicPuzzleAttempt(trackerId, puzzleId, attemptInput, now);

      if (status === 'solved') {
        const hasScheduledRevision = get().revisions.some(
          (revision) => revision.puzzleId === puzzleId && revision.status === 'scheduled',
        );

        if (!hasScheduledRevision) {
          const plan = planFirstRevision(get().settings.revisionIntervals);
          await saveLogicPuzzleScheduledRevision({
            userTrackerId: trackerId,
            puzzleId,
            dueAt: plan.dueAt,
            intervalDays: plan.intervalDays,
            intervalIndex: plan.intervalIndex,
          });
        }
      }

      await refreshSnapshot(trackerId);
    },

    saveWorkspaceDraft: async (puzzleId, patch) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before saving your workspace.');
      }

      const updated = await upsertLogicPuzzleProgress(trackerId, puzzleId, patch);
      const progress = new Map(get().progress);
      progress.set(puzzleId, updated);
      set({ progress });
    },

    revealNextHint: async (puzzleId) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before revealing hints.');
      }

      const puzzle = get().puzzles.find((item) => item.id === puzzleId);
      if (!puzzle || puzzle.hints.length === 0) {
        return 0;
      }

      const current = get().progress.get(puzzleId);
      const nextCount = getNextRevealedHintCount(puzzle.hints, current?.hintsRevealed ?? 0);
      const nextHintsUsed = computeEffectiveHintsUsed(
        current?.hintsUsed ?? 0,
        nextCount,
        puzzle.hints.length,
      );

      const updated = await upsertLogicPuzzleProgress(trackerId, puzzleId, {
        hintsRevealed: nextCount,
        hintsUsed: nextHintsUsed,
      });

      const progress = new Map(get().progress);
      progress.set(puzzleId, updated);
      set({ progress });
      return nextCount;
    },

    markSolutionRevealed: async (puzzleId) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        return;
      }

      const current = get().progress.get(puzzleId);
      if (current?.solutionRevealed) {
        return;
      }

      const updated = await upsertLogicPuzzleProgress(trackerId, puzzleId, {
        solutionRevealed: true,
      });
      const progress = new Map(get().progress);
      progress.set(puzzleId, updated);
      set({ progress });
    },

    recordAttempt: async (puzzleId, input) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before logging an attempt.');
      }

      const now = new Date().toISOString();
      const current = get().progress.get(puzzleId);
      const puzzle = get().puzzles.find((item) => item.id === puzzleId);
      const effectiveHintsUsed = computeEffectiveHintsUsed(
        input.hintsUsed,
        current?.hintsRevealed ?? 0,
        puzzle?.hints.length,
      );
      const normalizedInput: LogicPuzzleAttemptInput = {
        ...input,
        hintsUsed: effectiveHintsUsed,
      };
      const solvedAt =
        input.outcome === 'solved' ? (current?.solvedAt ?? now) : (current?.solvedAt ?? null);

      await upsertLogicPuzzleProgress(trackerId, puzzleId, {
        status: input.outcome,
        reasoningDraft: input.reasoning,
        submittedAnswer: input.submittedAnswer,
        isCorrect: input.isCorrect,
        hintsUsed: effectiveHintsUsed,
        timeSpentMinutes: input.timeSpentMinutes,
        solvedIndependently: input.solvedIndependently,
        notes: input.notes,
        lastAttemptedAt: now,
        solvedAt,
      });
      await createLogicPuzzleAttempt(trackerId, puzzleId, normalizedInput, now);

      if (input.outcome === 'solved') {
        const hasScheduledRevision = get().revisions.some(
          (revision) => revision.puzzleId === puzzleId && revision.status === 'scheduled',
        );

        if (!hasScheduledRevision) {
          const plan = planFirstRevision(get().settings.revisionIntervals);
          await saveLogicPuzzleScheduledRevision({
            userTrackerId: trackerId,
            puzzleId,
            dueAt: plan.dueAt,
            intervalDays: plan.intervalDays,
            intervalIndex: plan.intervalIndex,
          });
        }
      }

      await refreshSnapshot(trackerId);
    },

    addCustomCategory: async (input) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before creating categories.');
      }

      await createCustomCategory(trackerId, input, get().categories);
      await refreshSnapshot(trackerId);
    },

    removeCustomCategory: async (categoryId) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before removing categories.');
      }

      await deleteCustomCategory(categoryId);
      await refreshSnapshot(trackerId);
    },

    addCustomPuzzle: async (input) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before creating puzzles.');
      }

      await createCustomPuzzle(trackerId, input, get().puzzles);
      await refreshSnapshot(trackerId);
    },

    removeCustomPuzzle: async (puzzleId) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before removing puzzles.');
      }

      await deleteCustomPuzzle(puzzleId);
      await refreshSnapshot(trackerId);
    },

    scheduleRevision: async (puzzleId, dueAt, intervalDays, intervalIndex) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before scheduling a revision.');
      }

      await saveLogicPuzzleScheduledRevision({
        userTrackerId: trackerId,
        puzzleId,
        dueAt,
        intervalDays,
        intervalIndex,
      });
      await refreshSnapshot(trackerId);
    },

    completeRevision: async (revision, outcome, notes) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before completing a revision.');
      }

      await completeLogicPuzzleRevision(revision.id, outcome, notes);
      const plan = planNextRevision(
        get().settings.revisionIntervals,
        revision.intervalIndex,
        outcome,
      );

      if (plan) {
        await saveLogicPuzzleScheduledRevision({
          userTrackerId: trackerId,
          puzzleId: revision.puzzleId,
          dueAt: plan.dueAt,
          intervalDays: plan.intervalDays,
          intervalIndex: plan.intervalIndex,
        });
      }

      await refreshSnapshot(trackerId);
      return plan;
    },

    rescheduleRevision: async (revisionId, dueAt, intervalIndex) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before rescheduling a revision.');
      }

      const intervals = get().settings.revisionIntervals;
      const intervalDays = intervals[intervalIndex] ?? intervals[0] ?? 1;

      await rescheduleLogicPuzzleRevision(revisionId, dueAt, intervalDays, intervalIndex);
      await refreshSnapshot(trackerId);
    },

    saveSettings: async (intervals) => {
      const trackerId = get().trackerId;
      if (!trackerId) {
        throw new Error('Open the Logic Puzzle Tracker before updating revision settings.');
      }

      const validationError = validateRevisionIntervals(intervals);
      if (validationError) {
        throw new Error(validationError);
      }

      const settings = await updateLogicPuzzleRevisionSettings(trackerId, intervals);
      set({ settings });
    },

    reset: () => {
      set({ ...initialState, progress: new Map<string, LogicPuzzleProgress>() });
    },
  };
});

export function selectLogicProgressForPuzzle(puzzleId: string) {
  return (state: LogicPuzzleState): LogicPuzzleProgress =>
    state.progress.get(puzzleId) ?? createDefaultPuzzleProgress(state.trackerId ?? '', puzzleId);
}
