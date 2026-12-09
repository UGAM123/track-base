import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errors';

import { flattenRoadmapProblems } from '../lib/progress';
import { useAdvancedDsaStore } from '../store';
import {
  createAdvancedSyncRun,
  finishAdvancedSyncRun,
  getAdvancedIntegrationSnapshot,
  insertAdvancedImports,
  listAdvancedIntegrationAccounts,
  saveAdvancedIntegrationAccount,
  setAdvancedImportsStatus,
  touchAdvancedAccountSynced,
  updateAdvancedAccountAutoSync,
  updateAdvancedAccountProfile,
  updateAdvancedImportMatch,
} from './api';
import { isAcceptedStatus, parseManualImport } from './lib/manual-import';
import { extractProviderRoadmapProblems, selectRoadmapSubmissions } from './lib/matcher';
import {
  DEFAULT_INTEGRATION_PROVIDER_ID,
  getIntegrationProvider,
  isManualOnlyProvider,
} from './registry';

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
  /** Accepted submissions that did not match a problem for this provider in the advanced roadmap. */
  unmatched: number;
  /** Matched submissions automatically accepted when auto-sync is enabled. */
  autoApplied: number;
  /** Advanced roadmap problems newly transitioned to solved during auto-sync. */
  problemsSolved: number;
  /** Providers synced during this run (populated for multi-account auto-sync). */
  syncedProviders?: string[];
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
  accountsByProvider: Record<string, AdvancedIntegrationAccount | undefined>;
  profile: ExternalProfile | null;
  imports: AdvancedIntegrationImport[];
  runs: AdvancedIntegrationSyncRun[];
  busy: IntegrationBusy;
  load: (
    userTrackerId: string,
    options?: { force?: boolean; providerId?: string },
  ) => Promise<void>;
  selectProvider: (providerId: string) => Promise<void>;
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
  accountsByProvider: {} as Record<string, AdvancedIntegrationAccount | undefined>,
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

function providerDisplayName(providerId: string): string {
  return getIntegrationProvider(providerId)?.name ?? providerId;
}

function providerRoadmapProblems(providerId: string): MatchableProblem[] {
  return extractProviderRoadmapProblems(
    flattenRoadmapProblems(useAdvancedDsaStore.getState().roadmap),
    providerId,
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

function summarize(outcome: SyncOutcome, autoSync: boolean, providerName: string): string {
  const ignored =
    outcome.unmatched > 0
      ? ` ${outcome.unmatched} submission${outcome.unmatched === 1 ? '' : 's'} outside the Advanced DSA ${providerName} set ${outcome.unmatched === 1 ? 'was' : 'were'} ignored.`
      : '';

  if (autoSync && outcome.autoApplied > 0) {
    const solvedSummary =
      outcome.problemsSolved > 0
        ? `auto-marked ${outcome.problemsSolved} problem${outcome.problemsSolved === 1 ? '' : 's'} solved`
        : 'already marked solved';

    if (outcome.inserted > 0) {
      return `Imported ${outcome.inserted} Advanced DSA ${providerName} submission${outcome.inserted === 1 ? '' : 's'} (${solvedSummary}).${ignored}`;
    }

    return `Auto-accepted ${outcome.autoApplied} pending Advanced DSA ${providerName} submission${outcome.autoApplied === 1 ? '' : 's'} (${solvedSummary}).${ignored}`;
  }

  if (outcome.inserted === 0) {
    return `No new Advanced DSA ${providerName} submissions were found.${ignored}`;
  }

  return `Imported ${outcome.inserted} Advanced DSA ${providerName} submission${outcome.inserted === 1 ? '' : 's'}.${ignored}`;
}

export const useAdvancedIntegrationStore = create<AdvancedIntegrationState>()((set, get) => {
  let inFlightLoad: { key: string; promise: Promise<void> } | null = null;
  let inFlightAutoSync: Promise<SyncOutcome | null> | null = null;
  const lastAutoSyncByKey = new Map<string, number>();

  async function refresh(targetProviderId?: string) {
    const trackerId = get().trackerId;
    const activeProviderId = targetProviderId ?? get().providerId;

    if (!trackerId) {
      return;
    }

    const [snapshot, allAccounts] = await Promise.all([
      getAdvancedIntegrationSnapshot(trackerId, activeProviderId),
      Promise.resolve(listAdvancedIntegrationAccounts(trackerId)).catch(() => undefined),
    ]);

    const nextAccounts: Record<string, AdvancedIntegrationAccount | undefined> = {
      ...get().accountsByProvider,
    };

    if (Array.isArray(allAccounts)) {
      for (const acc of allAccounts) {
        nextAccounts[acc.providerId] = acc;
      }
    }

    if (snapshot.account) {
      nextAccounts[activeProviderId] = snapshot.account;
    } else if (!Array.isArray(allAccounts)) {
      delete nextAccounts[activeProviderId];
    }

    if (get().trackerId === trackerId && get().providerId === activeProviderId) {
      set({
        status: 'ready',
        account: snapshot.account,
        accountsByProvider: nextAccounts,
        imports: snapshot.imports,
        runs: snapshot.runs,
        error: null,
      });
    } else {
      set({ accountsByProvider: nextAccounts });
    }
  }

  async function autoApplyPendingImportsForProvider(
    targetProviderId: string,
    extraImports: AdvancedIntegrationImport[] = [],
  ): Promise<{ autoApplied: number; problemsSolved: number }> {
    const trackerId = get().trackerId;

    if (!trackerId) {
      return { autoApplied: 0, problemsSolved: 0 };
    }

    const snapshot = await getAdvancedIntegrationSnapshot(trackerId, targetProviderId);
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

    const label = providerDisplayName(targetProviderId);
    const updated = await useAdvancedDsaStore.getState().applyExternalSolves(
      applicable.map((item) => ({
        problemId: item.matchedProblemId as string,
        solvedAt: item.submittedAt,
        note: `Auto-synced from a public ${label} submission.`,
      })),
    );

    await setAdvancedImportsStatus(
      applicable.map((item) => item.id),
      'applied',
    );

    return { autoApplied: applicable.length, problemsSolved: updated };
  }

  async function persistSubmissionsForProvider(
    targetProviderId: string,
    autoSyncEnabled: boolean,
    submissions: ExternalSubmission[],
    syncRunId: string,
  ): Promise<SyncOutcome> {
    const trackerId = requireTrackerId(get());
    const accepted = dedupeSubmissions(submissions).filter((submission) =>
      isAcceptedStatus(submission.status),
    );
    const selection = selectRoadmapSubmissions(accepted, providerRoadmapProblems(targetProviderId));
    const rows = selection.selected.map((entry) => ({
      submission: entry.submission,
      matchedProblemId: entry.problemId,
      matchConfidence: entry.confidence,
    }));

    const inserted = await insertAdvancedImports({
      userTrackerId: trackerId,
      providerId: targetProviderId,
      syncRunId,
      imports: rows,
    });

    const autoResult = autoSyncEnabled
      ? await autoApplyPendingImportsForProvider(targetProviderId, inserted)
      : { autoApplied: 0, problemsSolved: 0 };

    return {
      inserted: inserted.length,
      matched: inserted.length,
      unmatched: selection.unmatched,
      autoApplied: autoResult.autoApplied,
      problemsSolved: autoResult.problemsSolved,
      syncedProviders: [targetProviderId],
    };
  }

  async function runProviderSubmissionSync(
    targetAccount: AdvancedIntegrationAccount,
  ): Promise<SyncOutcome> {
    const trackerId = requireTrackerId(get());
    const targetProviderId = targetAccount.providerId;
    const provider = getIntegrationProvider(targetProviderId);

    if (!provider) {
      throw new Error('This integration provider is not available.');
    }

    if (!provider.capabilities.submissionImport) {
      throw new Error(`${provider.name} supports manual import only.`);
    }

    const cooldownKey = `${trackerId}:${targetProviderId}:${targetAccount.username}`;
    lastAutoSyncByKey.set(cooldownKey, Date.now());

    const run = await createAdvancedSyncRun({
      userTrackerId: trackerId,
      providerId: targetProviderId,
      kind: 'submissions',
    });

    try {
      const submissions = await provider.fetchSubmissions(targetAccount.username);
      const outcome = await persistSubmissionsForProvider(
        targetProviderId,
        targetAccount.autoSync,
        submissions,
        run.id,
      );
      await finishAdvancedSyncRun(run.id, {
        status: outcome.inserted > 0 || outcome.autoApplied > 0 ? 'success' : 'partial',
        message: summarize(outcome, targetAccount.autoSync, provider.name),
        importedCount: outcome.inserted,
        matchedCount: outcome.matched,
      });
      const touched = await touchAdvancedAccountSynced(targetAccount.id);
      set((current) => ({
        accountsByProvider: {
          ...current.accountsByProvider,
          [targetProviderId]: touched,
        },
        ...(current.providerId === targetProviderId ? { account: touched } : {}),
      }));

      if (get().providerId === targetProviderId) {
        await refresh(targetProviderId);
      }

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
    }
  }

  return {
    ...initialState,

    load: async (userTrackerId, options) => {
      const state = get();
      const targetProviderId = options?.providerId ?? state.providerId;
      const loadKey = `${userTrackerId}:${targetProviderId}`;

      if (inFlightLoad && inFlightLoad.key === loadKey && !options?.force) {
        return inFlightLoad.promise;
      }

      if (
        state.status === 'ready' &&
        state.trackerId === userTrackerId &&
        state.providerId === targetProviderId &&
        !options?.force
      ) {
        return;
      }

      const switchedContext =
        state.trackerId !== userTrackerId || state.providerId !== targetProviderId;
      const switchedTracker = state.trackerId !== userTrackerId;

      set({
        status: 'loading',
        trackerId: userTrackerId,
        providerId: targetProviderId,
        error: null,
        ...(switchedTracker ? { accountsByProvider: {} } : {}),
        ...(switchedContext
          ? {
              account: switchedTracker
                ? null
                : (state.accountsByProvider[targetProviderId] ?? null),
              profile: null,
              imports: [],
              runs: [],
            }
          : {}),
      });

      const promise = (async () => {
        try {
          await refresh(targetProviderId);
        } catch (error) {
          set({
            status: 'error',
            error: getErrorMessage(error, 'Could not load your platform integration.'),
          });
        } finally {
          if (inFlightLoad?.key === loadKey) {
            inFlightLoad = null;
          }
        }
      })();

      inFlightLoad = { key: loadKey, promise };
      return promise;
    },

    selectProvider: async (nextProviderId) => {
      if (!getIntegrationProvider(nextProviderId)) {
        throw new Error(`Unknown integration provider "${nextProviderId}".`);
      }

      const state = get();

      if (state.providerId === nextProviderId && state.status === 'ready') {
        return;
      }

      if (!state.trackerId) {
        set({
          providerId: nextProviderId,
          account: state.accountsByProvider[nextProviderId] ?? null,
          profile: null,
          imports: [],
          runs: [],
          error: null,
        });
        return;
      }

      await get().load(state.trackerId, { force: true, providerId: nextProviderId });
    },

    reset: () => {
      inFlightLoad = null;
      inFlightAutoSync = null;
      lastAutoSyncByKey.clear();
      set({ ...initialState });
    },

    saveUsername: async (rawUsername, options) => {
      const trackerId = requireTrackerId(get());
      const activeProviderId = get().providerId;
      const provider = getIntegrationProvider(activeProviderId);
      const username = rawUsername.trim();

      if (!provider) {
        throw new Error('This integration provider is not available.');
      }

      if (isManualOnlyProvider(provider)) {
        throw new Error(`${provider.name} supports manual import only.`);
      }

      if (!username) {
        throw new Error(`Enter your public ${provider.name} username.`);
      }

      set({ busy: 'username' });

      try {
        const account = await saveAdvancedIntegrationAccount({
          userTrackerId: trackerId,
          providerId: activeProviderId,
          username,
          profileUrl: provider.profileUrl(username),
          ...(options?.autoSync !== undefined ? { autoSync: options.autoSync } : {}),
        });
        for (const key of [...lastAutoSyncByKey.keys()]) {
          if (key.startsWith(`${trackerId}:${activeProviderId}:`)) {
            lastAutoSyncByKey.delete(key);
          }
        }
        set((current) => ({
          account,
          accountsByProvider: {
            ...current.accountsByProvider,
            [activeProviderId]: account,
          },
          profile: null,
        }));
        return account;
      } finally {
        set({ busy: null });
      }
    },

    setAutoSync: async (enabled) => {
      const account = get().account;
      const activeProviderId = get().providerId;
      const provider = getIntegrationProvider(activeProviderId);

      if (isManualOnlyProvider(provider)) {
        throw new Error(`${provider?.name ?? 'This provider'} supports manual import only.`);
      }

      if (!account) {
        throw new Error('Save your public username before enabling auto-sync.');
      }

      set({ busy: 'autosync' });
      let updatedAccount: AdvancedIntegrationAccount;

      try {
        updatedAccount = await updateAdvancedAccountAutoSync(account.id, enabled);
        set((current) => ({
          account: updatedAccount,
          accountsByProvider: {
            ...current.accountsByProvider,
            [activeProviderId]: updatedAccount,
          },
        }));
      } finally {
        set({ busy: null });
      }

      if (!enabled) {
        const trackerId = get().trackerId;
        if (trackerId) {
          for (const key of [...lastAutoSyncByKey.keys()]) {
            if (key.startsWith(`${trackerId}:${activeProviderId}:`)) {
              lastAutoSyncByKey.delete(key);
            }
          }
        }
        return null;
      }

      try {
        return await get().syncSubmissions();
      } catch (error) {
        await autoApplyPendingImportsForProvider(activeProviderId)
          .then(() => refresh(activeProviderId))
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

        if (state.status !== 'ready' || state.busy !== null) {
          return null;
        }

        const candidateAccounts = new Map<string, AdvancedIntegrationAccount>();

        for (const acc of Object.values(state.accountsByProvider)) {
          if (acc) {
            candidateAccounts.set(acc.providerId, acc);
          }
        }

        if (state.account) {
          candidateAccounts.set(state.account.providerId, state.account);
        }

        const eligible = [...candidateAccounts.values()].filter((acc) => {
          const provider = getIntegrationProvider(acc.providerId);
          if (!acc.autoSync || !acc.username || !provider?.capabilities.submissionImport) {
            return false;
          }

          const key = `${userTrackerId}:${acc.providerId}:${acc.username}`;
          const lastAt = lastAutoSyncByKey.get(key);
          const now = Date.now();

          if (lastAt !== undefined && now - lastAt < ADVANCED_AUTO_SYNC_COOLDOWN_MS) {
            return false;
          }

          return true;
        });

        if (eligible.length === 0) {
          return null;
        }

        set({ busy: 'sync' });
        const aggregate: SyncOutcome = {
          inserted: 0,
          matched: 0,
          unmatched: 0,
          autoApplied: 0,
          problemsSolved: 0,
          syncedProviders: [],
        };
        let anySucceeded = false;

        try {
          for (const acc of eligible) {
            const key = `${userTrackerId}:${acc.providerId}:${acc.username}`;
            lastAutoSyncByKey.set(key, Date.now());

            try {
              const outcome = await runProviderSubmissionSync(acc);
              anySucceeded = true;
              aggregate.inserted += outcome.inserted;
              aggregate.matched += outcome.matched;
              aggregate.unmatched += outcome.unmatched;
              aggregate.autoApplied += outcome.autoApplied;
              aggregate.problemsSolved += outcome.problemsSolved;
              aggregate.syncedProviders?.push(acc.providerId);
            } catch {
              // Non-fatal during background auto-sync; other configured providers still sync.
            }
          }
        } finally {
          set({ busy: null });
        }

        return anySucceeded ? aggregate : null;
      })();

      inFlightAutoSync = task.finally(() => {
        inFlightAutoSync = null;
      });

      return inFlightAutoSync;
    },

    lookupProfile: async () => {
      const account = get().account;
      const activeProviderId = get().providerId;
      const provider = getIntegrationProvider(activeProviderId);
      const trackerId = requireTrackerId(get());

      if (!provider) {
        throw new Error('This integration provider is not available.');
      }

      if (!provider.capabilities.profileLookup) {
        throw new Error(`${provider.name} does not support automatic profile lookup.`);
      }

      if (!account) {
        throw new Error('Save your public username before looking up a profile.');
      }

      set({ busy: 'profile' });
      const run = await createAdvancedSyncRun({
        userTrackerId: trackerId,
        providerId: activeProviderId,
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
          message: `Loaded public ${provider.name} profile for ${profile.username}.`,
        });
        set((current) => ({
          account: updated,
          accountsByProvider: {
            ...current.accountsByProvider,
            [activeProviderId]: updated,
          },
          profile,
        }));
        await refresh(activeProviderId);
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
      const activeProviderId = get().providerId;
      const provider = getIntegrationProvider(activeProviderId);
      requireTrackerId(get());

      if (!provider) {
        throw new Error('This integration provider is not available.');
      }

      if (!provider.capabilities.submissionImport) {
        throw new Error(`${provider.name} supports manual import only.`);
      }

      if (!account) {
        throw new Error('Save your public username before syncing.');
      }

      set({ busy: 'sync' });

      try {
        return await runProviderSubmissionSync(account);
      } finally {
        set({ busy: null });
      }
    },

    importManual: async (input) => {
      const trackerId = requireTrackerId(get());
      const activeProviderId = get().providerId;
      const providerName = providerDisplayName(activeProviderId);
      const parsed = parseManualImport(input, { providerId: activeProviderId });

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
        providerId: activeProviderId,
        kind: 'manual',
      });

      try {
        const autoSyncActive = Boolean(
          get().account?.autoSync &&
          getIntegrationProvider(activeProviderId)?.capabilities.submissionImport,
        );
        const outcome = await persistSubmissionsForProvider(
          activeProviderId,
          autoSyncActive,
          parsed.submissions,
          run.id,
        );
        await finishAdvancedSyncRun(run.id, {
          status: outcome.inserted > 0 || outcome.autoApplied > 0 ? 'success' : 'partial',
          message: summarize(outcome, autoSyncActive, providerName),
          importedCount: outcome.inserted,
          matchedCount: outcome.matched,
        });
        await refresh(activeProviderId);
        return {
          ...outcome,
          errors:
            outcome.unmatched > 0
              ? [
                  ...parsed.errors,
                  `${outcome.unmatched} submission${outcome.unmatched === 1 ? '' : 's'} did not match a ${providerName} problem in the advanced roadmap and ${outcome.unmatched === 1 ? 'was' : 'were'} skipped.`,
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
            note: `Imported from a verified ${providerDisplayName(item.providerId)} submission.`,
          })),
        );
        await setAdvancedImportsStatus(
          applicable.map((item) => item.id),
          'applied',
        );
        await refresh(get().providerId);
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
