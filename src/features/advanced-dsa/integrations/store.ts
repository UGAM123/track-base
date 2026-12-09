import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errors';

import { flattenRoadmapProblems } from '../lib/progress';
import { useAdvancedDsaStore } from '../store';
import {
  createAdvancedSyncRun,
  finishAdvancedSyncRun,
  getAdvancedIntegrationSnapshot,
  insertAdvancedImports,
  saveAdvancedIntegrationAccount,
  setAdvancedImportsStatus,
  touchAdvancedAccountSynced,
  updateAdvancedAccountAutoSync,
  updateAdvancedAccountProfile,
  updateAdvancedImportMatch,
} from './api';
import { isAcceptedStatus, parseManualImport } from './lib/manual-import';
import { extractLeetCodeRoadmapProblems, selectRoadmapSubmissions } from './lib/matcher';
import { DEFAULT_INTEGRATION_PROVIDER_ID, getIntegrationProvider } from './registry';

import type {
  AdvancedIntegrationAccount,
  AdvancedIntegrationImport,
  AdvancedIntegrationSyncRun,
} from './api';
import type { MatchableProblem } from './lib/matcher';
import type { ExternalProfile, ExternalSubmission } from './types';

type IntegrationStatus = 'idle' | 'loading' | 'ready' | 'error';
type IntegrationBusy = 'username' | 'profile' | 'sync' | 'apply' | 'manual' | 'autosync' | null;

export const ADVANCED_AUTO_SYNC_COOLDOWN_MS = 5 * 60 * 1000;

export interface SyncOutcome {
  inserted: number;
  matched: number;
  /** Accepted submissions that did not match a LeetCode problem in the advanced roadmap. */
  unmatched: number;
  /** Matched submissions automatically accepted when auto-sync is enabled. */
  autoApplied: number;
  /** Advanced LeetCode roadmap problems newly transitioned to solved during auto-sync. */
  problemsSolved: number;
}

export interface ManualImportOutcome extends SyncOutcome {
  errors: string[];
}

export interface ApplyOutcome {
  applied: number;
  updated: number;
  skipped: number;
}

interface AdvancedIntegrationState {
  status: IntegrationStatus;
  error: string | null;
  trackerId: string | null;
  providerId: string;
  account: AdvancedIntegrationAccount | null;
  profile: ExternalProfile | null;
  imports: AdvancedIntegrationImport[];
  runs: AdvancedIntegrationSyncRun[];
  busy: IntegrationBusy;
  load: (userTrackerId: string, options?: { force?: boolean }) => Promise<void>;
  reset: () => void;
  saveUsername: (
    username: string,
    options?: { autoSync?: boolean },
  ) => Promise<AdvancedIntegrationAccount>;
  setAutoSync: (enabled: boolean) => Promise<SyncOutcome | null>;
  autoSyncIfNeeded: (userTrackerId: string) => Promise<SyncOutcome | null>;
  lookupProfile: () => Promise<ExternalProfile>;
  syncSubmissions: () => Promise<SyncOutcome>;
  importManual: (input: string) => Promise<ManualImportOutcome>;
  updateMatch: (importId: string, problemId: string | null) => Promise<void>;
  applyImports: (importIds: string[]) => Promise<ApplyOutcome>;
  ignoreImport: (importId: string) => Promise<void>;
}

const initialState = {
  status: 'idle' as IntegrationStatus,
  error: null as string | null,
  trackerId: null as string | null,
  providerId: DEFAULT_INTEGRATION_PROVIDER_ID,
  account: null as AdvancedIntegrationAccount | null,
  profile: null as ExternalProfile | null,
  imports: [] as AdvancedIntegrationImport[],
  runs: [] as AdvancedIntegrationSyncRun[],
  busy: null as IntegrationBusy,
};

function requireTrackerId(state: AdvancedIntegrationState): string {
  if (!state.trackerId) {
    throw new Error('Open the advanced tracker before using platform integrations.');
  }

  return state.trackerId;
}

function leetCodeRoadmapProblems(): MatchableProblem[] {
  return extractLeetCodeRoadmapProblems(
    flattenRoadmapProblems(useAdvancedDsaStore.getState().roadmap),
  );
}

function dedupeSubmissions(submissions: ExternalSubmission[]): ExternalSubmission[] {
  const unique = new Map<string, ExternalSubmission>();

  for (const submission of submissions) {
    if (!unique.has(submission.externalId)) {
      unique.set(submission.externalId, submission);
    }
  }

  return [...unique.values()];
}

function summarize(outcome: SyncOutcome, autoSync: boolean): string {
  const ignored =
    outcome.unmatched > 0
      ? ` ${outcome.unmatched} submission${outcome.unmatched === 1 ? '' : 's'} outside the Advanced DSA LeetCode set ${outcome.unmatched === 1 ? 'was' : 'were'} ignored.`
      : '';

  if (autoSync && outcome.autoApplied > 0) {
    const solvedSummary =
      outcome.problemsSolved > 0
        ? `auto-marked ${outcome.problemsSolved} problem${outcome.problemsSolved === 1 ? '' : 's'} solved`
        : 'already marked solved';

    if (outcome.inserted > 0) {
      return `Imported ${outcome.inserted} Advanced DSA LeetCode submission${outcome.inserted === 1 ? '' : 's'} (${solvedSummary}).${ignored}`;
    }

    return `Auto-accepted ${outcome.autoApplied} pending Advanced DSA LeetCode submission${outcome.autoApplied === 1 ? '' : 's'} (${solvedSummary}).${ignored}`;
  }

  if (outcome.inserted === 0) {
    return `No new Advanced DSA LeetCode submissions were found.${ignored}`;
  }

  return `Imported ${outcome.inserted} Advanced DSA LeetCode submission${outcome.inserted === 1 ? '' : 's'}.${ignored}`;
}

export const useAdvancedIntegrationStore = create<AdvancedIntegrationState>()((set, get) => {
  let inFlightLoad: { trackerId: string; promise: Promise<void> } | null = null;
  let inFlightAutoSync: Promise<SyncOutcome | null> | null = null;
  let lastAutoSyncKey: string | null = null;
  let lastAutoSyncAt: number | null = null;

  async function refresh() {
    const trackerId = get().trackerId;

    if (!trackerId) {
      return;
    }

    const snapshot = await getAdvancedIntegrationSnapshot(trackerId, get().providerId);
    set({
      status: 'ready',
      account: snapshot.account,
      imports: snapshot.imports,
      runs: snapshot.runs,
      error: null,
    });
  }

  async function autoApplyPendingImports(
    extraImports: AdvancedIntegrationImport[] = [],
  ): Promise<{ autoApplied: number; problemsSolved: number }> {
    const trackerId = get().trackerId;

    if (!trackerId) {
      return { autoApplied: 0, problemsSolved: 0 };
    }

    const snapshot = await getAdvancedIntegrationSnapshot(trackerId, get().providerId);
    const byId = new Map<string, AdvancedIntegrationImport>();

    for (const item of snapshot.imports) {
      byId.set(item.id, item);
    }

    for (const item of extraImports) {
      byId.set(item.id, item);
    }

    const applicable = [...byId.values()].filter(
      (item) =>
        item.importStatus === 'pending' &&
        item.matchedProblemId !== null &&
        isAcceptedStatus(item.status),
    );

    if (applicable.length === 0) {
      return { autoApplied: 0, problemsSolved: 0 };
    }

    const updated = await useAdvancedDsaStore.getState().applyExternalSolves(
      applicable.map((item) => ({
        problemId: item.matchedProblemId as string,
        solvedAt: item.submittedAt,
        note: 'Auto-synced from a public LeetCode submission.',
      })),
    );

    await setAdvancedImportsStatus(
      applicable.map((item) => item.id),
      'applied',
    );

    return { autoApplied: applicable.length, problemsSolved: updated };
  }

  async function persistSubmissions(
    submissions: ExternalSubmission[],
    syncRunId: string,
  ): Promise<SyncOutcome> {
    const trackerId = requireTrackerId(get());
    const accepted = dedupeSubmissions(submissions).filter((submission) =>
      isAcceptedStatus(submission.status),
    );
    const selection = selectRoadmapSubmissions(accepted, leetCodeRoadmapProblems());
    const rows = selection.selected.map((entry) => ({
      submission: entry.submission,
      matchedProblemId: entry.problemId,
      matchConfidence: entry.confidence,
    }));

    const inserted = await insertAdvancedImports({
      userTrackerId: trackerId,
      providerId: get().providerId,
      syncRunId,
      imports: rows,
    });

    const autoResult = get().account?.autoSync
      ? await autoApplyPendingImports(inserted)
      : { autoApplied: 0, problemsSolved: 0 };

    return {
      inserted: inserted.length,
      matched: inserted.length,
      unmatched: selection.unmatched,
      autoApplied: autoResult.autoApplied,
      problemsSolved: autoResult.problemsSolved,
    };
  }

  return {
    ...initialState,

    load: async (userTrackerId, options) => {
      const state = get();

      if (inFlightLoad && inFlightLoad.trackerId === userTrackerId && !options?.force) {
        return inFlightLoad.promise;
      }

      if (state.status === 'ready' && state.trackerId === userTrackerId && !options?.force) {
        return;
      }

      const switchedTracker = state.trackerId !== userTrackerId;
      set({
        status: 'loading',
        trackerId: userTrackerId,
        error: null,
        ...(switchedTracker
          ? {
              account: null,
              profile: null,
              imports: [],
              runs: [],
            }
          : {}),
      });

      const promise = (async () => {
        try {
          await refresh();
        } catch (error) {
          set({
            status: 'error',
            error: getErrorMessage(error, 'Could not load your platform integration.'),
          });
        } finally {
          if (inFlightLoad?.trackerId === userTrackerId) {
            inFlightLoad = null;
          }
        }
      })();

      inFlightLoad = { trackerId: userTrackerId, promise };
      return promise;
    },

    reset: () => {
      inFlightLoad = null;
      inFlightAutoSync = null;
      lastAutoSyncKey = null;
      lastAutoSyncAt = null;
      set({ ...initialState });
    },

    saveUsername: async (rawUsername, options) => {
      const trackerId = requireTrackerId(get());
      const provider = getIntegrationProvider(get().providerId);
      const username = rawUsername.trim();

      if (!provider) {
        throw new Error('This integration provider is not available.');
      }

      if (!username) {
        throw new Error('Enter your public platform username.');
      }

      set({ busy: 'username' });

      try {
        const account = await saveAdvancedIntegrationAccount({
          userTrackerId: trackerId,
          providerId: get().providerId,
          username,
          profileUrl: provider.profileUrl(username),
          ...(options?.autoSync !== undefined ? { autoSync: options.autoSync } : {}),
        });
        lastAutoSyncKey = null;
        lastAutoSyncAt = null;
        set({ account, profile: null });
        return account;
      } finally {
        set({ busy: null });
      }
    },

    setAutoSync: async (enabled) => {
      const account = get().account;

      if (!account) {
        throw new Error('Save your public username before enabling auto-sync.');
      }

      set({ busy: 'autosync' });
      let updatedAccount: AdvancedIntegrationAccount;

      try {
        updatedAccount = await updateAdvancedAccountAutoSync(account.id, enabled);
        set({ account: updatedAccount });
      } finally {
        set({ busy: null });
      }

      if (!enabled) {
        lastAutoSyncKey = null;
        lastAutoSyncAt = null;
        return null;
      }

      try {
        return await get().syncSubmissions();
      } catch (error) {
        await autoApplyPendingImports()
          .then(() => refresh())
          .catch(() => undefined);
        throw error;
      }
    },

    autoSyncIfNeeded: async (userTrackerId) => {
      if (inFlightAutoSync) {
        return inFlightAutoSync;
      }

      const task = (async (): Promise<SyncOutcome | null> => {
        if (get().busy !== null) {
          return null;
        }

        if (get().status !== 'ready' || get().trackerId !== userTrackerId) {
          await get().load(userTrackerId);
        }

        const state = get();
        const account = state.account;

        if (
          state.status !== 'ready' ||
          state.busy !== null ||
          !account ||
          !account.autoSync ||
          !account.username
        ) {
          return null;
        }

        const key = `${userTrackerId}:${account.username}`;
        const now = Date.now();

        if (
          lastAutoSyncKey === key &&
          lastAutoSyncAt !== null &&
          now - lastAutoSyncAt < ADVANCED_AUTO_SYNC_COOLDOWN_MS
        ) {
          return null;
        }

        lastAutoSyncKey = key;
        lastAutoSyncAt = now;

        try {
          return await get().syncSubmissions();
        } catch {
          return null;
        }
      })();

      inFlightAutoSync = task.finally(() => {
        inFlightAutoSync = null;
      });

      return inFlightAutoSync;
    },

    lookupProfile: async () => {
      const account = get().account;
      const provider = getIntegrationProvider(get().providerId);
      const trackerId = requireTrackerId(get());

      if (!account) {
        throw new Error('Save your public username before looking up a profile.');
      }

      if (!provider) {
        throw new Error('This integration provider is not available.');
      }

      set({ busy: 'profile' });
      const run = await createAdvancedSyncRun({
        userTrackerId: trackerId,
        providerId: get().providerId,
        kind: 'profile',
      });

      try {
        const profile = await provider.lookupProfile(account.username);

        if (!profile) {
          throw new Error(`No public profile was found for "${account.username}".`);
        }

        const updated = await updateAdvancedAccountProfile(account.id, {
          displayName: profile.displayName,
          profileUrl: profile.profileUrl,
        });
        await finishAdvancedSyncRun(run.id, {
          status: 'success',
          message: `Loaded public profile for ${profile.username}.`,
        });
        set({ account: updated, profile });
        await refresh();
        return profile;
      } catch (error) {
        await finishAdvancedSyncRun(run.id, {
          status: 'error',
          message: getErrorMessage(error, 'Could not load the public profile.'),
          errorCode: 'profile-lookup',
        }).catch(() => undefined);
        throw error;
      } finally {
        set({ busy: null });
      }
    },

    syncSubmissions: async () => {
      const account = get().account;
      const provider = getIntegrationProvider(get().providerId);
      const trackerId = requireTrackerId(get());

      if (!account) {
        throw new Error('Save your public username before syncing.');
      }

      if (!provider) {
        throw new Error('This integration provider is not available.');
      }

      if (!provider.capabilities.submissionImport) {
        throw new Error('This provider does not support automatic submission import.');
      }

      lastAutoSyncKey = `${trackerId}:${account.username}`;
      lastAutoSyncAt = Date.now();
      set({ busy: 'sync' });
      const run = await createAdvancedSyncRun({
        userTrackerId: trackerId,
        providerId: get().providerId,
        kind: 'submissions',
      });

      try {
        const submissions = await provider.fetchSubmissions(account.username, 100);
        const outcome = await persistSubmissions(submissions, run.id);
        await finishAdvancedSyncRun(run.id, {
          status: outcome.inserted > 0 || outcome.autoApplied > 0 ? 'success' : 'partial',
          message: summarize(outcome, account.autoSync),
          importedCount: outcome.inserted,
          matchedCount: outcome.matched,
        });
        set({ account: await touchAdvancedAccountSynced(account.id) });
        await refresh();
        return outcome;
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code ?? 'sync')
            : 'sync';
        await finishAdvancedSyncRun(run.id, {
          status: 'error',
          message: getErrorMessage(error, 'Automatic sync failed. Use manual import instead.'),
          errorCode: code,
        }).catch(() => undefined);
        throw error;
      } finally {
        set({ busy: null });
      }
    },

    importManual: async (input) => {
      const trackerId = requireTrackerId(get());
      const parsed = parseManualImport(input);

      if (parsed.submissions.length === 0) {
        return {
          inserted: 0,
          matched: 0,
          unmatched: 0,
          autoApplied: 0,
          problemsSolved: 0,
          errors: parsed.errors.length > 0 ? parsed.errors : ['No submissions were found.'],
        };
      }

      set({ busy: 'manual' });
      const run = await createAdvancedSyncRun({
        userTrackerId: trackerId,
        providerId: get().providerId,
        kind: 'manual',
      });

      try {
        const outcome = await persistSubmissions(parsed.submissions, run.id);
        await finishAdvancedSyncRun(run.id, {
          status: outcome.inserted > 0 || outcome.autoApplied > 0 ? 'success' : 'partial',
          message: summarize(outcome, Boolean(get().account?.autoSync)),
          importedCount: outcome.inserted,
          matchedCount: outcome.matched,
        });
        await refresh();
        return {
          ...outcome,
          errors:
            outcome.unmatched > 0
              ? [
                  ...parsed.errors,
                  `${outcome.unmatched} submission${outcome.unmatched === 1 ? '' : 's'} did not match a LeetCode problem in the advanced roadmap and ${outcome.unmatched === 1 ? 'was' : 'were'} skipped.`,
                ]
              : parsed.errors,
        };
      } catch (error) {
        await finishAdvancedSyncRun(run.id, {
          status: 'error',
          message: getErrorMessage(error, 'Could not import those submissions.'),
          errorCode: 'manual-import',
        }).catch(() => undefined);
        throw error;
      } finally {
        set({ busy: null });
      }
    },

    updateMatch: async (importId, problemId) => {
      const updated = await updateAdvancedImportMatch(importId, problemId);
      set({
        imports: get().imports.map((item) => (item.id === updated.id ? updated : item)),
      });
    },

    applyImports: async (importIds) => {
      const requested = new Set(importIds);
      const selected = get().imports.filter((item) => requested.has(item.id));
      const applicable = selected.filter(
        (item) => item.matchedProblemId !== null && isAcceptedStatus(item.status),
      );
      const skipped = selected.length - applicable.length;

      if (applicable.length === 0) {
        return { applied: 0, updated: 0, skipped };
      }

      set({ busy: 'apply' });

      try {
        const updated = await useAdvancedDsaStore.getState().applyExternalSolves(
          applicable.map((item) => ({
            problemId: item.matchedProblemId as string,
            solvedAt: item.submittedAt,
            note: 'Imported from a verified LeetCode submission.',
          })),
        );
        await setAdvancedImportsStatus(
          applicable.map((item) => item.id),
          'applied',
        );
        await refresh();
        return { applied: applicable.length, updated, skipped };
      } finally {
        set({ busy: null });
      }
    },

    ignoreImport: async (importId) => {
      await setAdvancedImportsStatus([importId], 'ignored');
      set({
        imports: get().imports.map((item) =>
          item.id === importId ? { ...item, importStatus: 'ignored', appliedAt: null } : item,
        ),
      });
    },
  };
});
