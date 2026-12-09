import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errors';

import {
  completeAdvancedRevision,
  createAdvancedAttempt,
  getAdvancedSnapshot,
  rescheduleAdvancedRevision,
  saveAdvancedScheduledRevision,
  skipAdvancedScheduledRevision,
  updateAdvancedRevisionSettings,
  upsertAdvancedProgress,
} from './api';
import { createDefaultProgress } from './lib/progress';
import {
  DEFAULT_REVISION_INTERVALS,
  planFirstRevision,
  planNextRevision,
  validateRevisionIntervals,
} from './lib/revision-schedule';

import type { RevisionPlan } from './lib/revision-schedule';
import type { AdvancedSnapshot } from './api';
import type {
  AdvancedAttempt,
  AdvancedAttemptInput,
  AdvancedAttemptOutcome,
  AdvancedPhase,
  AdvancedProblemStatus,
  AdvancedProgress,
  AdvancedProgressPatch,
  AdvancedRevision,
  AdvancedRevisionOutcome,
  AdvancedSettings,
} from './types';

type AdvancedLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface AdvancedExternalSolvedEntry {
  problemId: string;
  solvedAt?: string | null;
  note?: string;
}

interface AdvancedState {
  status: AdvancedLoadStatus;
  trackerId: string | null;
  roadmap: AdvancedPhase[];
  progress: Map<string, AdvancedProgress>;
  attempts: AdvancedAttempt[];
  revisions: AdvancedRevision[];
  settings: AdvancedSettings;
  error: string | null;
  load: (trackerId: string, options?: { force?: boolean }) => Promise<void>;
  reload: () => Promise<void>;
  updateStatus: (problemId: string, status: AdvancedProblemStatus) => Promise<void>;
  saveDetails: (problemId: string, patch: AdvancedProgressPatch) => Promise<void>;
  recordAttempt: (problemId: string, input: AdvancedAttemptInput) => Promise<void>;
  applyExternalSolves: (entries: AdvancedExternalSolvedEntry[]) => Promise<number>;
  scheduleRevision: (
    problemId: string,
    dueAt: string,
    intervalDays: number,
    intervalIndex: number,
  ) => Promise<void>;
  completeRevision: (
    revision: AdvancedRevision,
    outcome: AdvancedRevisionOutcome,
    notes: string,
  ) => Promise<RevisionPlan | null>;
  rescheduleRevision: (revisionId: string, dueAt: string, intervalIndex: number) => Promise<void>;
  saveSettings: (intervals: number[]) => Promise<void>;
  reset: () => void;
}

const initialState = {
  status: 'idle' as AdvancedLoadStatus,
  trackerId: null as string | null,
  roadmap: [] as AdvancedPhase[],
  progress: new Map<string, AdvancedProgress>(),
  attempts: [] as AdvancedAttempt[],
  revisions: [] as AdvancedRevision[],
  settings: { revisionIntervals: DEFAULT_REVISION_INTERVALS } as AdvancedSettings,
  error: null as string | null,
};

function toSnapshotState(snapshot: AdvancedSnapshot) {
  return {
    progress: new Map(snapshot.progress.map((entry) => [entry.problemId, entry])),
    attempts: snapshot.attempts,
    revisions: snapshot.revisions,
    settings: snapshot.settings,
  };
}

function emptyAttemptInput(outcome: AdvancedAttemptOutcome): AdvancedAttemptInput {
  return {
    outcome,
    approach: '',
    solution: '',
    notes: '',
    timeComplexity: '',
    spaceComplexity: '',
    timeSpentMinutes: null,
    hintsUsed: 0,
    solvedIndependently: false,
  };
}

export const useAdvancedDsaStore = create<AdvancedState>()((set, get) => {
  async function refreshSnapshot(trackerId: string) {
    const snapshot = await getAdvancedSnapshot(trackerId);
    set(toSnapshotState(snapshot));
  }

  async function applyAttempt(problemId: string, input: AdvancedAttemptInput) {
    const trackerId = get().trackerId;

    if (!trackerId) {
      throw new Error('Open the advanced tracker before recording progress.');
    }

    const now = new Date().toISOString();
    const current = get().progress.get(problemId);
    const solvedAt =
      input.outcome === 'solved' ? (current?.solvedAt ?? now) : (current?.solvedAt ?? null);

    await upsertAdvancedProgress(trackerId, problemId, {
      status: input.outcome,
      approach: input.approach,
      solution: input.solution,
      notes: input.notes,
      timeComplexity: input.timeComplexity,
      spaceComplexity: input.spaceComplexity,
      timeSpentMinutes: input.timeSpentMinutes,
      hintsUsed: input.hintsUsed,
      solvedIndependently: input.solvedIndependently,
      lastAttemptedAt: now,
      solvedAt,
    });
    await createAdvancedAttempt(trackerId, problemId, input);

    if (input.outcome === 'solved') {
      const hasScheduledRevision = get().revisions.some(
        (revision) => revision.problemId === problemId && revision.status === 'scheduled',
      );

      if (!hasScheduledRevision) {
        const plan = planFirstRevision(get().settings.revisionIntervals);
        await saveAdvancedScheduledRevision({
          userTrackerId: trackerId,
          problemId,
          dueAt: plan.dueAt,
          intervalDays: plan.intervalDays,
          intervalIndex: plan.intervalIndex,
        });
      }
    }

    await refreshSnapshot(trackerId);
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
              progress: new Map<string, AdvancedProgress>(),
              attempts: [],
              revisions: [],
              settings: { revisionIntervals: DEFAULT_REVISION_INTERVALS },
            }
          : {}),
      });

      try {
        const snapshot = await getAdvancedSnapshot(trackerId);

        set({
          status: 'ready',
          roadmap: snapshot.phases,
          ...toSnapshotState(snapshot),
          error: null,
        });
      } catch (error) {
        set({
          status: 'error',
          error: getErrorMessage(error, 'Could not load your advanced tracker data.'),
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

    updateStatus: async (problemId, status) => {
      const trackerId = get().trackerId;

      if (!trackerId) {
        throw new Error('Open the advanced tracker before updating progress.');
      }

      if (status === 'not_started') {
        await skipAdvancedScheduledRevision(trackerId, problemId);
        await upsertAdvancedProgress(trackerId, problemId, {
          status,
          solvedAt: null,
          lastAttemptedAt: null,
        });
        await refreshSnapshot(trackerId);
        return;
      }

      const now = new Date().toISOString();
      const current = get().progress.get(problemId);
      const solvedAt =
        status === 'solved' ? (current?.solvedAt ?? now) : (current?.solvedAt ?? null);

      // Status changes keep existing notes and solution details untouched; only
      // an explicit attempt dialog overwrites those fields.
      await upsertAdvancedProgress(trackerId, problemId, {
        status,
        lastAttemptedAt: now,
        solvedAt,
      });
      await createAdvancedAttempt(trackerId, problemId, emptyAttemptInput(status), now);

      if (status === 'solved') {
        const hasScheduledRevision = get().revisions.some(
          (revision) => revision.problemId === problemId && revision.status === 'scheduled',
        );

        if (!hasScheduledRevision) {
          const plan = planFirstRevision(get().settings.revisionIntervals);
          await saveAdvancedScheduledRevision({
            userTrackerId: trackerId,
            problemId,
            dueAt: plan.dueAt,
            intervalDays: plan.intervalDays,
            intervalIndex: plan.intervalIndex,
          });
        }
      }

      await refreshSnapshot(trackerId);
    },

    saveDetails: async (problemId, patch) => {
      const trackerId = get().trackerId;

      if (!trackerId) {
        throw new Error('Open the advanced tracker before saving notes.');
      }

      const updated = await upsertAdvancedProgress(trackerId, problemId, patch);
      const progress = new Map(get().progress);
      progress.set(problemId, updated);
      set({ progress });
    },

    recordAttempt: async (problemId, input) => {
      await applyAttempt(problemId, input);
    },

    applyExternalSolves: async (entries) => {
      const trackerId = get().trackerId;

      if (!trackerId) {
        throw new Error('Open the advanced tracker before importing progress.');
      }

      const byProblem = new Map<string, AdvancedExternalSolvedEntry>();

      for (const entry of entries) {
        const current = byProblem.get(entry.problemId);

        if (!current || (entry.solvedAt ?? '') < (current.solvedAt ?? '')) {
          byProblem.set(entry.problemId, entry);
        }
      }

      const currentProgress = get().progress;
      const targets = [...byProblem.values()].filter((entry) => {
        const progress = currentProgress.get(entry.problemId);
        return !(progress?.status === 'solved' && progress.solvedAt);
      });

      if (targets.length === 0) {
        return 0;
      }

      const now = new Date().toISOString();

      await Promise.all(
        targets.map((entry) => {
          const solvedAt = entry.solvedAt ?? now;
          return upsertAdvancedProgress(trackerId, entry.problemId, {
            status: 'solved',
            lastAttemptedAt: solvedAt,
            solvedAt,
          });
        }),
      );

      await Promise.all(
        targets.map((entry) =>
          createAdvancedAttempt(
            trackerId,
            entry.problemId,
            {
              ...emptyAttemptInput('solved'),
              notes: entry.note ?? 'Imported solved submission.',
            },
            entry.solvedAt ?? now,
          ),
        ),
      );

      const scheduled = new Set(
        get()
          .revisions.filter((revision) => revision.status === 'scheduled')
          .map((revision) => revision.problemId),
      );
      const revisionTargets = targets.filter((entry) => !scheduled.has(entry.problemId));
      const plan = planFirstRevision(get().settings.revisionIntervals);

      await Promise.all(
        revisionTargets.map((entry) =>
          saveAdvancedScheduledRevision({
            userTrackerId: trackerId,
            problemId: entry.problemId,
            dueAt: plan.dueAt,
            intervalDays: plan.intervalDays,
            intervalIndex: plan.intervalIndex,
          }),
        ),
      );

      await refreshSnapshot(trackerId);
      return targets.length;
    },

    scheduleRevision: async (problemId, dueAt, intervalDays, intervalIndex) => {
      const trackerId = get().trackerId;

      if (!trackerId) {
        throw new Error('Open the advanced tracker before scheduling a revision.');
      }

      await saveAdvancedScheduledRevision({
        userTrackerId: trackerId,
        problemId,
        dueAt,
        intervalDays,
        intervalIndex,
      });
      await refreshSnapshot(trackerId);
    },

    completeRevision: async (revision, outcome, notes) => {
      const trackerId = get().trackerId;

      if (!trackerId) {
        throw new Error('Open the advanced tracker before completing a revision.');
      }

      await completeAdvancedRevision(revision.id, outcome, notes);
      const plan = planNextRevision(
        get().settings.revisionIntervals,
        revision.intervalIndex,
        outcome,
      );

      if (plan) {
        await saveAdvancedScheduledRevision({
          userTrackerId: trackerId,
          problemId: revision.problemId,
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
        throw new Error('Open the advanced tracker before rescheduling a revision.');
      }

      const intervals = get().settings.revisionIntervals;
      const intervalDays = intervals[intervalIndex] ?? intervals[0] ?? 1;

      await rescheduleAdvancedRevision(revisionId, dueAt, intervalDays, intervalIndex);
      await refreshSnapshot(trackerId);
    },

    saveSettings: async (intervals) => {
      const trackerId = get().trackerId;

      if (!trackerId) {
        throw new Error('Open the advanced tracker before updating revision settings.');
      }

      const validationError = validateRevisionIntervals(intervals);

      if (validationError) {
        throw new Error(validationError);
      }

      const settings = await updateAdvancedRevisionSettings(trackerId, intervals);
      set({ settings });
    },

    reset: () => {
      set({ ...initialState, progress: new Map<string, AdvancedProgress>() });
    },
  };
});

export function selectAdvancedProgressForProblem(problemId: string) {
  return (state: AdvancedState): AdvancedProgress =>
    state.progress.get(problemId) ?? createDefaultProgress(state.trackerId ?? '', problemId);
}
