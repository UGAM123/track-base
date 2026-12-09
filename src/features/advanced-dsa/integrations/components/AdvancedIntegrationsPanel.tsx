import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Button,
  Chip,
  CircularProgress,
  FormControlLabel,
  MenuItem,
  Switch,
  TextField,
} from '@mui/material';
import {
  CloudSyncRounded,
  OpenInNewRounded,
  PersonSearchRounded,
  UploadFileRounded,
} from '@mui/icons-material';

import { useToastStore } from '@/components/feedback/toast-store';
import { DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { SectionCard } from '@/components/ui/SectionCard';
import { getErrorMessage } from '@/lib/errors';
import { cn, formatDateTime } from '@/lib/format';

import { flattenRoadmapProblems } from '../../lib/progress';
import { useAdvancedDsaStore } from '../../store';
import { isAcceptedStatus } from '../lib/manual-import';
import { extractProviderRoadmapProblems, summarizeProviderRoadmapCoverage } from '../lib/matcher';
import { getIntegrationProvider, integrationProviders, isManualOnlyProvider } from '../registry';
import { useAdvancedIntegrationStore } from '../store';
import { AdvancedManualImportDialog } from './AdvancedManualImportDialog';
import { LeetCodeJsonHelpButton } from './LeetCodeJsonHelpButton';

import type { DataTableColumn } from '@/components/ui/DataTable';
import type { AdvancedIntegrationImport, AdvancedIntegrationSyncRun } from '../api';

const importStatusStyles = {
  pending: { color: 'warning', label: 'Pending review' },
  applied: { color: 'success', label: 'Accepted' },
  ignored: { color: 'default', label: 'Ignored' },
} as const;

const runStatusStyles = {
  success: { color: 'success', label: 'Success' },
  partial: { color: 'warning', label: 'Partial' },
  error: { color: 'error', label: 'Error' },
} as const;

const runKindLabels: Record<string, string> = {
  profile: 'Profile lookup',
  submissions: 'Submission sync',
  manual: 'Manual import',
};

function formatPlatformBreakdown(entries: { platform: string; count: number }[]): string {
  const parts = entries.map((entry) => `${entry.platform} (${entry.count})`);

  if (parts.length <= 1) {
    return parts[0] ?? 'other platforms';
  }

  if (parts.length === 2) {
    return `${parts[0]} and ${parts[1]}`;
  }

  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

function syncTransportHint(providerId: string): string {
  if (providerId === 'leetcode') {
    return 'Public sync fetches only your ~20 most recent accepted submissions via the optional proxy. To import older solved problems, use Manual import with your LeetCode JSON.';
  }

  if (providerId === 'codeforces') {
    return 'Lookups and syncs read directly from the official public Codeforces REST API. If Codeforces is unreachable, manual import always works.';
  }

  if (providerId === 'atcoder') {
    return 'Lookups and syncs read public submissions from the community AtCoder Problems index. If the index is delayed or offline, manual import always works.';
  }

  return 'Manual import parses your pasted tasks locally in the browser and never sends credentials.';
}

export function AdvancedIntegrationsPanel() {
  const showToast = useToastStore((state) => state.show);
  const trackerId = useAdvancedDsaStore((state) => state.trackerId);
  const roadmap = useAdvancedDsaStore((state) => state.roadmap);

  const status = useAdvancedIntegrationStore((state) => state.status);
  const error = useAdvancedIntegrationStore((state) => state.error);
  const providerId = useAdvancedIntegrationStore((state) => state.providerId);
  const account = useAdvancedIntegrationStore((state) => state.account);
  const accountsByProvider = useAdvancedIntegrationStore((state) => state.accountsByProvider);
  const imports = useAdvancedIntegrationStore((state) => state.imports);
  const runs = useAdvancedIntegrationStore((state) => state.runs);
  const profile = useAdvancedIntegrationStore((state) => state.profile);
  const busy = useAdvancedIntegrationStore((state) => state.busy);
  const load = useAdvancedIntegrationStore((state) => state.load);
  const selectProvider = useAdvancedIntegrationStore((state) => state.selectProvider);
  const saveUsername = useAdvancedIntegrationStore((state) => state.saveUsername);
  const setAutoSync = useAdvancedIntegrationStore((state) => state.setAutoSync);
  const lookupProfile = useAdvancedIntegrationStore((state) => state.lookupProfile);
  const syncSubmissions = useAdvancedIntegrationStore((state) => state.syncSubmissions);
  const importManual = useAdvancedIntegrationStore((state) => state.importManual);
  const updateMatch = useAdvancedIntegrationStore((state) => state.updateMatch);
  const applyImports = useAdvancedIntegrationStore((state) => state.applyImports);
  const ignoreImport = useAdvancedIntegrationStore((state) => state.ignoreImport);

  const [usernameInput, setUsernameInput] = useState('');
  const [autoSyncDraft, setAutoSyncDraft] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [pendingOnly, setPendingOnly] = useState(true);
  const [roadmapOnly, setRoadmapOnly] = useState(true);
  const [page, setPage] = useState(0);
  const rowsPerPage = 10;

  const provider = getIntegrationProvider(providerId);
  const providerName = provider?.name ?? 'External platform';
  const manualOnly = isManualOnlyProvider(provider);
  const usernameFieldLabel = provider?.usernameLabel ?? `${providerName} username`;

  const allProblems = useMemo(() => flattenRoadmapProblems(roadmap), [roadmap]);
  const providerProblems = useMemo(
    () => extractProviderRoadmapProblems(allProblems, providerId),
    [allProblems, providerId],
  );
  const providerCountsByTab = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of integrationProviders) {
      counts.set(item.id, extractProviderRoadmapProblems(allProblems, item.id).length);
    }
    return counts;
  }, [allProblems]);
  const platformCoverage = useMemo(
    () => summarizeProviderRoadmapCoverage(allProblems, providerId),
    [allProblems, providerId],
  );
  const problemTitles = useMemo(
    () => new Map(allProblems.map((problem) => [problem.id, problem.title])),
    [allProblems],
  );

  useEffect(() => {
    if (trackerId) {
      void load(trackerId);
    }
  }, [trackerId, load]);

  useEffect(() => {
    setUsernameInput(account?.username ?? '');
  }, [account?.username, providerId]);

  useEffect(() => {
    setAutoSyncDraft(Boolean(account?.autoSync));
  }, [account?.autoSync, providerId]);

  const pending = imports.filter((item) => item.importStatus === 'pending');
  const pendingMatched = pending.filter(
    (item) => item.matchedProblemId !== null && isAcceptedStatus(item.status),
  );
  const visibleImports = imports.filter((item) => {
    if (pendingOnly && item.importStatus !== 'pending') {
      return false;
    }

    if (roadmapOnly && item.matchedProblemId === null) {
      return false;
    }

    return true;
  });
  const pagedImports = visibleImports.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const busyProfile = busy === 'profile';
  const busySync = busy === 'sync';
  const busySaving = busy === 'username';
  const busyApplying = busy === 'apply';
  const busyAutoSync = busy === 'autosync';
  const autoSyncEnabled = account ? account.autoSync : autoSyncDraft;

  const profileStatCards = useMemo(() => {
    if (profile?.statItems && profile.statItems.length > 0) {
      return profile.statItems;
    }

    if (profile?.stats) {
      return [
        { label: 'Total solved', value: profile.stats.totalSolved },
        { label: 'Easy', value: profile.stats.easySolved },
        { label: 'Medium', value: profile.stats.mediumSolved },
        { label: 'Hard', value: profile.stats.hardSolved },
      ];
    }

    return null;
  }, [profile]);

  function formatSyncToast(
    result: {
      inserted: number;
      unmatched: number;
      autoApplied: number;
      problemsSolved: number;
    },
    autoSyncActive: boolean,
    prefix?: string,
  ): { message: string; tone: 'success' | 'info' } {
    const ignored =
      result.unmatched > 0
        ? ` ${result.unmatched} solved problem${result.unmatched === 1 ? '' : 's'} outside the Advanced DSA ${providerName} set ${result.unmatched === 1 ? 'was' : 'were'} ignored.`
        : '';
    const lead = prefix ? `${prefix} · ` : '';

    if (autoSyncActive) {
      if (result.problemsSolved > 0) {
        return {
          message: `${lead}Auto-synced ${result.autoApplied} roadmap submission${result.autoApplied === 1 ? '' : 's'} and marked ${result.problemsSolved} problem${result.problemsSolved === 1 ? '' : 's'} solved.${ignored}`,
          tone: 'success',
        };
      }

      if (result.autoApplied > 0) {
        return {
          message: `${lead}Auto-accepted ${result.autoApplied} roadmap submission${result.autoApplied === 1 ? '' : 's'} (already marked solved).${ignored}`,
          tone: 'info',
        };
      }

      return {
        message: `${lead}No new roadmap submissions to mark solved.${ignored}`,
        tone: prefix ? 'success' : 'info',
      };
    }

    return {
      message:
        result.inserted > 0
          ? `${lead}Imported ${result.inserted} roadmap submissions.${ignored} Review them below.`
          : `${lead}No new roadmap submissions were found.${ignored}`,
      tone: result.inserted > 0 || Boolean(prefix) ? 'success' : 'info',
    };
  }

  async function handleSelectProvider(nextProviderId: string) {
    if (nextProviderId === providerId || busy !== null) {
      return;
    }

    setPage(0);
    setManualOpen(false);
    try {
      await selectProvider(nextProviderId);
    } catch (switchError) {
      showToast(getErrorMessage(switchError, 'Could not switch platform integration.'), 'error');
    }
  }

  async function handleSaveUsername() {
    try {
      const saved = await saveUsername(
        usernameInput,
        account ? undefined : { autoSync: autoSyncDraft },
      );

      if (saved.autoSync) {
        try {
          const outcome = await syncSubmissions();
          const toast = formatSyncToast(outcome, true, `${providerName} username saved`);
          showToast(toast.message, toast.tone);
        } catch (syncError) {
          showToast(
            `${providerName} username saved, but auto-sync failed: ${getErrorMessage(syncError, 'Use manual import instead.')}`,
            'warning',
          );
        }
        return;
      }

      showToast(`${providerName} username saved. Run a lookup or sync next.`, 'success');
    } catch (saveError) {
      showToast(getErrorMessage(saveError, 'Could not save that username.'), 'error');
    }
  }

  async function handleToggleAutoSync(nextEnabled: boolean) {
    if (!account) {
      setAutoSyncDraft(nextEnabled);
      return;
    }

    try {
      const outcome = await setAutoSync(nextEnabled);

      if (!nextEnabled) {
        showToast('Auto-sync disabled. Future imports will wait for manual review.', 'info');
        return;
      }

      if (outcome) {
        const toast = formatSyncToast(outcome, true, `Auto-sync enabled for @${account.username}`);
        showToast(toast.message, toast.tone);
      } else {
        showToast(`Auto-sync enabled for @${account.username}.`, 'success');
      }
    } catch (toggleError) {
      const currentAutoSync = useAdvancedIntegrationStore.getState().account?.autoSync;

      if (nextEnabled && currentAutoSync) {
        showToast(
          `Auto-sync enabled, but initial sync failed: ${getErrorMessage(toggleError, 'Use manual import instead.')}`,
          'warning',
        );
        return;
      }

      showToast(getErrorMessage(toggleError, 'Could not update auto-sync.'), 'error');
    }
  }

  async function handleLookup() {
    try {
      const result = await lookupProfile();
      showToast(`Loaded the public ${providerName} profile for ${result.username}.`, 'success');
    } catch (lookupError) {
      showToast(getErrorMessage(lookupError, 'Could not load the public profile.'), 'error');
    }
  }

  async function handleSync() {
    try {
      const result = await syncSubmissions();
      const toast = formatSyncToast(result, Boolean(account?.autoSync));
      showToast(toast.message, toast.tone);
    } catch (syncError) {
      showToast(
        getErrorMessage(syncError, 'Automatic sync failed. Use manual import instead.'),
        'error',
      );
    }
  }

  async function handleManualImport(input: string) {
    const result = await importManual(input);
    const ignored =
      result.unmatched > 0
        ? ` ${result.unmatched} problem${result.unmatched === 1 ? '' : 's'} outside the Advanced DSA ${providerName} set ${result.unmatched === 1 ? 'was' : 'were'} ignored.`
        : '';
    const autoSummary =
      !manualOnly && account?.autoSync && result.autoApplied > 0
        ? result.problemsSolved > 0
          ? ` Auto-marked ${result.problemsSolved} problem${result.problemsSolved === 1 ? '' : 's'} solved.`
          : ' Those problems were already solved.'
        : ' Review before accepting.';
    showToast(
      result.inserted > 0 || result.autoApplied > 0
        ? `Imported ${result.inserted} roadmap submissions.${ignored}${autoSummary}`
        : `No new roadmap-matching submissions were found.${ignored}`,
      result.errors.length > 0
        ? 'warning'
        : result.inserted > 0 || result.autoApplied > 0
          ? 'success'
          : 'info',
    );
  }

  async function handleMatchChange(importId: string, problemId: string) {
    try {
      await updateMatch(importId, problemId || null);
    } catch (matchError) {
      showToast(getErrorMessage(matchError, 'Could not update that match.'), 'error');
    }
  }

  async function handleApply(importIds: string[]) {
    try {
      const outcome = await applyImports(importIds);
      showToast(
        outcome.applied > 0
          ? outcome.updated > 0
            ? `Accepted ${outcome.applied} imports · ${outcome.updated} problem${outcome.updated === 1 ? '' : 's'} marked solved.`
            : `Accepted ${outcome.applied} imports. Those problems were already solved.`
          : outcome.skipped > 0
            ? 'Only accepted submissions matched to the roadmap can be applied.'
            : 'Select a matched problem before applying.',
        outcome.applied > 0 ? 'success' : 'warning',
      );
    } catch (applyError) {
      showToast(getErrorMessage(applyError, 'Could not apply those imports.'), 'error');
    }
  }

  async function handleIgnore(importId: string) {
    try {
      await ignoreImport(importId);
      showToast('Import ignored. Your progress was not changed.', 'info');
    } catch (ignoreError) {
      showToast(getErrorMessage(ignoreError, 'Could not ignore that import.'), 'error');
    }
  }

  const columns: DataTableColumn<AdvancedIntegrationImport>[] = [
    {
      id: 'problem',
      header: 'Submission',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{row.title}</p>
          <p className="mt-0.5 text-[11px] text-subtle">
            {row.number ? `#${row.number} · ` : ''}
            {row.slug} · {formatDateTime(row.submittedAt)}
          </p>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Result',
      width: '110px',
      hideBelow: 'sm',
      render: (row) => (
        <Chip
          size="small"
          label={row.status}
          variant="outlined"
          color={isAcceptedStatus(row.status) ? 'success' : 'default'}
        />
      ),
    },
    {
      id: 'match',
      header: `${providerName} roadmap match`,
      width: '240px',
      render: (row) =>
        row.importStatus === 'applied' ? (
          <span className="text-xs text-muted">
            {row.matchedProblemId
              ? (problemTitles.get(row.matchedProblemId) ?? 'Matched')
              : 'Not matched'}
          </span>
        ) : (
          <TextField
            select
            size="small"
            value={row.matchedProblemId ?? ''}
            onChange={(event) => void handleMatchChange(row.id, event.target.value)}
            disabled={busy !== null}
            sx={{ minWidth: 210 }}
          >
            <MenuItem value="">
              <em>Not matched</em>
            </MenuItem>
            {providerProblems.map((problem) => (
              <MenuItem key={problem.id} value={problem.id}>
                {problem.problemNumber ? `#${problem.problemNumber} · ` : ''}
                {problem.title}
              </MenuItem>
            ))}
          </TextField>
        ),
    },
    {
      id: 'import-status',
      header: 'State',
      width: '130px',
      hideBelow: 'md',
      render: (row) => {
        const style = importStatusStyles[row.importStatus];
        return <Chip size="small" label={style.label} color={style.color} variant="outlined" />;
      },
    },
    {
      id: 'actions',
      header: '',
      width: '160px',
      align: 'right',
      render: (row) =>
        row.importStatus === 'pending' ? (
          <div className="flex justify-end gap-1">
            <Button
              size="small"
              variant="contained"
              disabled={busy !== null || !row.matchedProblemId || !isAcceptedStatus(row.status)}
              onClick={() => void handleApply([row.id])}
            >
              Accept
            </Button>
            <Button
              size="small"
              color="inherit"
              disabled={busy !== null}
              onClick={() => void handleIgnore(row.id)}
            >
              Ignore
            </Button>
          </div>
        ) : (
          <span className="text-[11px] text-subtle">
            {row.appliedAt ? formatDateTime(row.appliedAt) : '—'}
          </span>
        ),
    },
  ];

  const platformSelector = (
    <div
      role="tablist"
      aria-label="Coding platform integrations"
      className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-surface p-1.5"
    >
      {integrationProviders.map((item) => {
        const selected = item.id === providerId;
        const itemManualOnly = isManualOnlyProvider(item);
        const linkedAccount =
          item.id === providerId ? account : (accountsByProvider[item.id] ?? null);
        const count = providerCountsByTab.get(item.id) ?? 0;

        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            disabled={busy !== null}
            onClick={() => void handleSelectProvider(item.id)}
            className={cn(
              'flex items-center gap-2 rounded-lg px-3.5 py-2 text-left text-sm font-medium transition-colors disabled:opacity-60',
              selected
                ? 'bg-brand/15 text-brand-strong'
                : 'text-muted hover:bg-elevated hover:text-ink',
            )}
          >
            <span>{item.name}</span>
            <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-semibold text-subtle">
              {count}
            </span>
            {itemManualOnly ? (
              <span className="text-[11px] font-normal text-subtle">Manual</span>
            ) : linkedAccount?.autoSync ? (
              <span className="text-[11px] font-medium text-success">Auto</span>
            ) : linkedAccount?.username ? (
              <span className="max-w-[96px] truncate text-[11px] font-normal text-subtle">
                @{linkedAccount.username}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="space-y-4">
        {platformSelector}
        <LoadingState label={`Loading ${providerName} integration…`} />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="space-y-4">
        {platformSelector}
        <ErrorState
          title={`Could not load ${providerName} integration`}
          message={error ?? 'Apply the latest database migration and try again.'}
          onRetry={() => {
            if (trackerId) {
              void load(trackerId, { force: true, providerId });
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {platformSelector}

      <SectionCard
        title={`${providerName} integration`}
        description={
          manualOnly
            ? 'Manual-only task import with review before progress changes. No username, password, or session cookie is used.'
            : 'Best-effort public data import with optional auto-sync or manual review before progress changes.'
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            {manualOnly ? (
              <Chip size="small" label="Manual only" color="info" variant="outlined" />
            ) : (
              account?.autoSync && (
                <Chip size="small" label="Auto-sync on" color="success" variant="outlined" />
              )
            )}
            <Chip size="small" label="Optional" variant="outlined" />
          </div>
        }
      >
        <div className="flex flex-col gap-5">
          <Alert severity="warning">
            <strong>Some questions in this roadmap are not from {providerName}.</strong>{' '}
            {platformCoverage.totalCount > 0 && platformCoverage.otherCount > 0 ? (
              <>
                <strong>{platformCoverage.providerCount}</strong> of the{' '}
                <strong>{platformCoverage.totalCount}</strong> Advanced DSA problems are hosted on{' '}
                {providerName}. The remaining <strong>{platformCoverage.otherCount}</strong>{' '}
                problems are from {formatPlatformBreakdown(platformCoverage.otherPlatforms)} —
                switch platform tabs above to sync or import them, or log progress directly from the
                Roadmap or Problems tab.
              </>
            ) : (
              <>
                The Advanced DSA roadmap spans LeetCode, Codeforces, AtCoder, and CSES — switch
                platform tabs above to manage each platform&apos;s problems.
              </>
            )}
          </Alert>

          {manualOnly ? (
            <Alert severity="info">
              <strong>CSES is manual-only.</strong> CSES does not expose a public API or public
              per-task solve list, and TrackBase never asks for your CSES password or session
              cookie. Paste solved CSES task URLs, task IDs, titles, JSON, or your saved{' '}
              <code>cses.fi/problemset/</code> HTML to queue matches for review.
            </Alert>
          ) : (
            <Alert severity="info">
              TrackBase never asks for a {providerName} password, session cookie, or authentication
              token. Only a public username and public submission summaries are used. Imports wait
              for your review unless you enable auto-sync.
            </Alert>
          )}

          {provider && provider.limitations.length > 0 && (
            <div className="rounded-xl border border-line bg-elevated/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-subtle">
                Provider limitations
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-muted">
                {provider.limitations.map((limitation) => (
                  <li key={limitation} className="flex gap-2">
                    <span aria-hidden>•</span>
                    <span>{limitation}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {manualOnly ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-line bg-elevated/30 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Manual CSES import</p>
                <p className="mt-1 text-xs leading-5 text-muted">
                  Import any of the {providerProblems.length} CSES roadmap tasks by pasting task
                  URLs, numeric IDs, titles, or saved CSES problemset HTML.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<OpenInNewRounded fontSize="small" />}
                  component="a"
                  href={provider?.profileUrl('') ?? 'https://cses.fi/problemset/'}
                  target="_blank"
                  rel="noreferrer"
                >
                  CSES Problem Set
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<UploadFileRounded fontSize="small" />}
                  onClick={() => setManualOpen(true)}
                  disabled={busy !== null}
                >
                  Manual import
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <TextField
                  fullWidth
                  size="small"
                  label={usernameFieldLabel}
                  value={usernameInput}
                  onChange={(event) => setUsernameInput(event.target.value)}
                  helperText="Public username only. You can replace it at any time."
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="contained"
                    onClick={() => void handleSaveUsername()}
                    disabled={busy !== null || usernameInput.trim().length === 0}
                    startIcon={
                      busySaving ? <CircularProgress size={16} color="inherit" /> : undefined
                    }
                  >
                    Save username
                  </Button>
                  {account && provider?.capabilities.profileLookup && (
                    <Button
                      variant="outlined"
                      onClick={() => void handleLookup()}
                      disabled={busyProfile || busySync || busyAutoSync}
                      startIcon={
                        busyProfile ? (
                          <CircularProgress size={16} color="inherit" />
                        ) : (
                          <PersonSearchRounded fontSize="small" />
                        )
                      }
                    >
                      Look up profile
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-xl border border-line bg-elevated/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">Auto-sync solved problems</p>
                  <p className="mt-0.5 text-xs leading-5 text-muted">
                    {account
                      ? `Automatically sync @${account.username} and mark matched ${providerName} roadmap problems solved without manual approval.`
                      : `Enable to automatically sync your saved username and mark matched ${providerName} roadmap problems solved without manual approval.`}
                  </p>
                </div>
                <FormControlLabel
                  className="shrink-0"
                  control={
                    <Switch
                      checked={autoSyncEnabled}
                      onChange={(event) => void handleToggleAutoSync(event.target.checked)}
                      disabled={busy !== null}
                      slotProps={{ input: { 'aria-label': 'Auto-sync solved problems' } }}
                    />
                  }
                  label={
                    <span className="text-xs font-medium text-ink">
                      {busyAutoSync ? 'Updating…' : autoSyncEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  }
                />
              </div>

              {account && (
                <div className="rounded-2xl border border-line bg-surface p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        src={profile?.avatarUrl ?? undefined}
                        sx={{ width: 44, height: 44, bgcolor: 'primary.main', fontSize: 15 }}
                      >
                        {account.username.slice(0, 2).toUpperCase()}
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {profile?.displayName || account.displayName || account.username}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          @{account.username}
                          {account.lastSyncedAt
                            ? ` · last sync ${formatDateTime(account.lastSyncedAt)}`
                            : ' · never synced'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<OpenInNewRounded fontSize="small" />}
                        component="a"
                        href={account.profileUrl ?? provider?.profileUrl(account.username) ?? '#'}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Public profile
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => void handleSync()}
                        disabled={busySync || busyProfile}
                        startIcon={
                          busySync ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : (
                            <CloudSyncRounded fontSize="small" />
                          )
                        }
                      >
                        Sync submissions
                      </Button>
                    </div>
                  </div>

                  {profileStatCards && (
                    <div
                      className={cn(
                        'mt-4 grid grid-cols-2 gap-3',
                        profileStatCards.length > 2 ? 'sm:grid-cols-4' : 'sm:grid-cols-2',
                      )}
                    >
                      {profileStatCards.map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl border border-line bg-elevated/40 p-3"
                        >
                          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                            {item.label}
                          </p>
                          <p className="mt-1 text-lg font-semibold text-ink">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <p className="text-xs leading-5 text-muted">{syncTransportHint(providerId)}</p>
                <div className="flex items-center gap-1.5">
                  {providerId === 'leetcode' && (
                    <LeetCodeJsonHelpButton onOpenManualImport={() => setManualOpen(true)} />
                  )}
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<UploadFileRounded fontSize="small" />}
                    onClick={() => setManualOpen(true)}
                    disabled={busy !== null}
                  >
                    Manual import
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Imported submissions"
        description={
          !manualOnly && account?.autoSync
            ? `Only submissions that match the ${providerProblems.length} ${providerName} problems in the Advanced DSA roadmap are imported. Auto-sync automatically accepts matched submissions and marks problems solved.`
            : `Only submissions that match the ${providerProblems.length} ${providerName} problems in the Advanced DSA roadmap are imported. Nothing changes until you accept an import.`
        }
        action={
          <div className="flex flex-wrap items-center justify-end gap-3">
            <label className="flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                className="h-4 w-4 accent-indigo-500"
                checked={roadmapOnly}
                onChange={(event) => {
                  setRoadmapOnly(event.target.checked);
                  setPage(0);
                }}
              />
              Roadmap only
            </label>
            <label className="flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                className="h-4 w-4 accent-indigo-500"
                checked={pendingOnly}
                onChange={(event) => {
                  setPendingOnly(event.target.checked);
                  setPage(0);
                }}
              />
              Pending only
            </label>
            <Button
              size="small"
              variant="contained"
              disabled={busyApplying || pendingMatched.length === 0}
              onClick={() => void handleApply(pendingMatched.map((item) => item.id))}
            >
              Accept all ({pendingMatched.length})
            </Button>
          </div>
        }
      >
        {imports.length === 0 ? (
          <EmptyState
            title="No imports yet"
            description={
              manualOnly
                ? `Use manual import to pull solved ${providerName} tasks into the review queue.`
                : `Run a sync or use manual import to pull public ${providerName} submissions into the review queue.`
            }
          />
        ) : (
          <DataTable<AdvancedIntegrationImport>
            columns={columns}
            rows={pagedImports}
            getRowId={(row) => row.id}
            emptyTitle={
              roadmapOnly ? 'No roadmap matches' : pendingOnly ? 'No pending imports' : 'No imports'
            }
            emptyDescription={
              roadmapOnly
                ? `Submissions that do not match a ${providerName} roadmap problem are hidden. Uncheck "Roadmap only" to review older unmatched rows.`
                : pendingOnly
                  ? 'Every imported submission has been accepted or ignored.'
                  : manualOnly
                    ? 'Use manual import to add solved tasks.'
                    : 'Run a sync or use manual import to add submissions.'
            }
            pagination={{
              count: visibleImports.length,
              page,
              rowsPerPage,
              rowsPerPageOptions: [10, 25, 50],
              onPageChange: setPage,
              onRowsPerPageChange: () => setPage(0),
            }}
          />
        )}
      </SectionCard>

      <SectionCard
        title="Sync history"
        description={
          manualOnly
            ? 'Manual imports recorded for CSES.'
            : 'Public lookups, automatic syncs, and manual imports with their errors.'
        }
      >
        {runs.length === 0 ? (
          <EmptyState
            title="No sync history"
            description={
              manualOnly
                ? 'Each manual CSES import is recorded here.'
                : 'Each lookup, sync, and manual import is recorded here.'
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {runs.map((run: AdvancedIntegrationSyncRun) => {
              const style = runStatusStyles[run.status];

              return (
                <li key={run.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Chip
                        size="small"
                        label={style.label}
                        color={style.color}
                        variant="outlined"
                      />
                      <span className="text-xs font-medium text-ink">
                        {runKindLabels[run.kind] ?? run.kind}
                      </span>
                    </div>
                    <span className="text-[11px] text-subtle">
                      {formatDateTime(run.finishedAt ?? run.startedAt)}
                    </span>
                  </div>
                  <p className="text-xs leading-5 text-muted">{run.message || 'No details.'}</p>
                  <p className="text-[11px] text-subtle">
                    {run.importedCount} imported · {run.matchedCount} matched
                    {run.errorCode ? ` · code ${run.errorCode}` : ''}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <AdvancedManualImportDialog
        open={manualOpen}
        providerId={providerId}
        providerName={providerName}
        onClose={() => setManualOpen(false)}
        onSubmit={handleManualImport}
      />
    </div>
  );
}
