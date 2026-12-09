import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errors';

import {
  completeRevision as completeRevisionRequest,
  createAttempt,
  getProgressSnapshot,
  getRoadmap,
  rescheduleRevision as rescheduleRevisionRequest,
  saveScheduledRevision,
  skipScheduledRevision,
  updateRevisionSettings,
  upsertProgress,
} from './api';
import { createDefaultProgress } from './lib/progress';
import {
  DEFAULT_REVISION_INTERVALS,
  planFirstRevision,
  planNextRevision,
  validateRevisionIntervals,
} from './lib/revision-schedule';

import type { RevisionPlan } from './lib/revision-schedule';
import type { DsaProgressSnapshot } from './api';
import type {
  DsaAttempt,
  DsaAttemptOutcome,
  DsaPhase,
  DsaProblemStatus,
  DsaProgress,
  DsaProgressPatch,
  DsaRevision,
  DsaRevisionOutcome,
  DsaSettings,
} from './types';

type DsaLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface ExternalSolvedEntry {
  problemId: string;
  solvedAt?: string;
  note?: string;
}

interface DsaState {
  status: DsaLoadStatus;
  trackerId: string | null;
  roadmap: DsaPhase[];
  progress: Map<string, DsaProgress>;
  attempts: DsaAttempt[];
  revisions: DsaRevision[];
  settings: DsaSettings;
  error: string | null;
  load: (trackerId: string, options?: { force?: boolean }) => Promise<void>;
  reload: () => Promise<void>;
  updateStatus: (problemId: string, status: DsaProblemStatus) => Promise<void>;
  saveDetails: (problemId: string, patch: DsaProgressPatch) => Promise<void>;
  recordAttempt: (problemId: string, outcome: DsaAttemptOutcome, notes: string) => Promise<void>;
  applyExternalSolves: (entries: ExternalSolvedEntry[]) => Promise<number>;
  scheduleRevision: (
    problemId: string,
    dueAt: string,
    intervalDays: number,
    intervalIndex: number,
  ) => Promise<void>;
  completeRevision: (
    revision: DsaRevision,
    outcome: DsaRevisionOutcome,
    notes: string,
  ) => Promise<RevisionPlan | null>;
  rescheduleRevision: (revisionId: string, dueAt: string, intervalIndex: number) => Promise<void>;
  saveSettings: (intervals: number[]) => Promise<void>;
  reset: () => void;
}

const initialState = {
  status: 'idle' as DsaLoadStatus,
  trackerId: null as string | null,
  roadmap: [] as DsaPhase[],
  progress: new Map<string, DsaProgress>(),
  attempts: [] as DsaAttempt[],
  revisions: [] as DsaRevision[],
  settings: { revisionIntervals: DEFAULT_REVISION_INTERVALS } as DsaSettings,
  error: null as string | null,
};

function toSnapshotState(snapshot: DsaProgressSnapshot) {
  return {
    progress: new Map(snapshot.progress.map((entry) => [entry.problemId, entry])),
    attempts: snapshot.attempts,
    revisions: snapshot.revisions,
    settings: snapshot.settings,
  };
}

export const useDsaStore = create<DsaState>()((set, get) => {
  async function refreshSnapshot(trackerId: string) {
    const snapshot = await getProgressSnapshot(trackerId);
    set(toSnapshotState(snapshot));
  }

  async function applyAttempt(problemId: string, outcome: DsaAttemptOutcome, notes: string) {
    const trackerId = get().trackerId;

    if (!trackerId) {
      throw new Error('Open the DSA tracker before recording progress.');
    }

    const now = new Date().toISOString();
    const current = get().progress.get(problemId);
    const solvedAt =
      outcome === 'solved' ? (current?.solvedAt ?? now) : (current?.solvedAt ?? null);

    await upsertProgress(trackerId, problemId, {
      status: outcome,
      lastAttemptedAt: now,
      solvedAt,
    });
    await createAttempt(trackerId, problemId, outcome, notes);

    if (outcome === 'solved') {
      const hasScheduledRevision = get().revisions.some(
        (revision) => revision.problemId === problemId && revision.status === 'scheduled',
      );

      if (!hasScheduledRevision) {
        const plan = planFirstRevision(get().settings.revisionIntervals);
        await saveScheduledRevision({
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
              progress: new Map<string, DsaProgress>(),
              attempts: [],
              revisions: [],
              settings: { revisionIntervals: DEFAULT_REVISION_INTERVALS },
            }
          : {}),
      });

      try {
        const [roadmap, snapshot] = await Promise.all([
          state.roadmap.length > 0 && !options?.force
            ? Promise.resolve(state.roadmap)
            : getRoadmap(),
          getProgressSnapshot(trackerId),
        ]);

        set({
          status: 'ready',
          roadmap,
          ...toSnapshotState(snapshot),
          error: null,
        });
      } catch (error) {
        set({
          status: 'error',
          error: getErrorMessage(error, 'Could not load your DSA tracker data.'),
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
      if (status === 'not_started') {
        const trackerId = get().trackerId;

        if (!trackerId) {
          throw new Error('Open the DSA tracker before updating progress.');
        }

        await skipScheduledRevision(trackerId, problemId);
        await upsertProgress(trackerId, problemId, {
          status,
          solvedAt: null,
          lastAttemptedAt: null,
        });
        await refreshSnapshot(trackerId);
        return;
      }

      await applyAttempt(problemId, status, '');
    },

    saveDetails: async (problemId, patch) => {
      const trackerId = get().trackerId;

      if (!trackerId) {
        throw new Error('Open the DSA tracker before saving notes.');
      }

      const updated = await upsertProgress(trackerId, problemId, {
        notes: patch.notes,
        approach: patch.approach,
        timeComplexity: patch.timeComplexity,
        spaceComplexity: patch.spaceComplexity,
      });
      const progress = new Map(get().progress);
      progress.set(problemId, updated);
      set({ progress });
    },

    recordAttempt: async (problemId, outcome, notes) => {
      await applyAttempt(problemId, outcome, notes);
    },

    applyExternalSolves: async (entries) => {
      const trackerId = get().trackerId;

      if (!trackerId) {
        throw new Error('Open the DSA tracker before importing progress.');
      }

      const byProblem = new Map<string, ExternalSolvedEntry>();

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
          return upsertProgress(trackerId, entry.problemId, {
            status: 'solved',
            lastAttemptedAt: solvedAt,
            solvedAt,
          });
        }),
      );

      await Promise.all(
        targets.map((entry) =>
          createAttempt(
            trackerId,
            entry.problemId,
            'solved',
            entry.note ?? 'Imported solved submission.',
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
          saveScheduledRevision({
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
        throw new Error('Open the DSA tracker before scheduling a revision.');
      }

      await saveScheduledRevision({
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
        throw new Error('Open the DSA tracker before completing a revision.');
      }

      await completeRevisionRequest(revision.id, outcome, notes);
      const plan = planNextRevision(
        get().settings.revisionIntervals,
        revision.intervalIndex,
        outcome,
      );

      if (plan) {
        await saveScheduledRevision({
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
        throw new Error('Open the DSA tracker before rescheduling a revision.');
      }

      const intervals = get().settings.revisionIntervals;
      const intervalDays = intervals[intervalIndex] ?? intervals[0] ?? 1;

      await rescheduleRevisionRequest(revisionId, dueAt, intervalDays, intervalIndex);
      await refreshSnapshot(trackerId);
    },

    saveSettings: async (intervals) => {
      const trackerId = get().trackerId;

      if (!trackerId) {
        throw new Error('Open the DSA tracker before updating revision settings.');
      }

      const validationError = validateRevisionIntervals(intervals);

      if (validationError) {
        throw new Error(validationError);
      }

      const settings = await updateRevisionSettings(trackerId, intervals);
      set({ settings });
    },

    reset: () => {
      set({ ...initialState, progress: new Map<string, DsaProgress>() });
    },
  };
});

export function selectProgressForProblem(problemId: string) {
  return (state: DsaState): DsaProgress =>
    state.progress.get(problemId) ?? createDefaultProgress(state.trackerId ?? '', problemId);
}
