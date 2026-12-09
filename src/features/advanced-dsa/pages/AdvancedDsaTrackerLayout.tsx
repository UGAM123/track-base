import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@mui/material';
import { ArrowBackRounded } from '@mui/icons-material';
import { Navigate, NavLink, Route, Routes } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { useToastStore } from '@/components/feedback/toast-store';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { useTrackersStore } from '@/features/trackers/store';
import { cn } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';

import {
  ADVANCED_DSA_DESCRIPTION,
  ADVANCED_DSA_TRACKER_ID,
  ADVANCED_DSA_TRACKER_NAME,
  ADVANCED_NAV_ITEMS,
  ADVANCED_ROUTES,
} from '../constants';
import { getIntegrationProvider } from '../integrations/registry';
import { useAdvancedIntegrationStore } from '../integrations/store';
import { useAdvancedDsaStore } from '../store';
import { AdvancedOverviewPage } from './AdvancedOverviewPage';
import { AdvancedProblemDetailPage } from './AdvancedProblemDetailPage';
import { AdvancedProblemsPage } from './AdvancedProblemsPage';
import { AdvancedRevisionsPage } from './AdvancedRevisionsPage';
import { AdvancedRoadmapPage } from './AdvancedRoadmapPage';

const AdvancedProgressPage = lazy(() =>
  import('./AdvancedProgressPage').then((module) => ({ default: module.AdvancedProgressPage })),
);
const AdvancedSettingsPage = lazy(() =>
  import('./AdvancedSettingsPage').then((module) => ({ default: module.AdvancedSettingsPage })),
);

export function AdvancedDsaTrackerLayout() {
  const trackersStatus = useTrackersStore((state) => state.status);
  const trackersError = useTrackersStore((state) => state.error);
  const userTrackers = useTrackersStore((state) => state.userTrackers);
  const loadTrackers = useTrackersStore((state) => state.load);
  const ensureTracker = useTrackersStore((state) => state.ensureTracker);

  const showToast = useToastStore((state) => state.show);
  const advancedStatus = useAdvancedDsaStore((state) => state.status);
  const advancedError = useAdvancedDsaStore((state) => state.error);
  const loadAdvanced = useAdvancedDsaStore((state) => state.load);
  const reloadAdvanced = useAdvancedDsaStore((state) => state.reload);
  const autoSyncAdvanced = useAdvancedIntegrationStore((state) => state.autoSyncIfNeeded);

  const [ensuring, setEnsuring] = useState(false);
  const [ensureError, setEnsureError] = useState<string | null>(null);
  const ensureRequested = useRef(false);

  const advancedUserTracker =
    userTrackers.find((tracker) => tracker.trackerId === ADVANCED_DSA_TRACKER_ID) ?? null;

  const openTracker = useCallback(async () => {
    setEnsuring(true);
    setEnsureError(null);

    try {
      await ensureTracker(ADVANCED_DSA_TRACKER_ID);
    } catch (error) {
      setEnsureError(getErrorMessage(error, 'Could not open the advanced tracker.'));
    } finally {
      setEnsuring(false);
    }
  }, [ensureTracker]);

  useEffect(() => {
    if (trackersStatus === 'idle') {
      void loadTrackers();
      return;
    }

    if (trackersStatus !== 'ready' || advancedUserTracker || ensureRequested.current) {
      return;
    }

    ensureRequested.current = true;
    void openTracker();
  }, [trackersStatus, advancedUserTracker, loadTrackers, openTracker]);

  useEffect(() => {
    if (advancedUserTracker) {
      void loadAdvanced(advancedUserTracker.id);
    }
  }, [advancedUserTracker, loadAdvanced]);

  useEffect(() => {
    if (!advancedUserTracker || advancedStatus !== 'ready') {
      return;
    }

    let cancelled = false;

    const triggerAutoSync = () => {
      void autoSyncAdvanced(advancedUserTracker.id).then((outcome) => {
        if (!cancelled && outcome && outcome.problemsSolved > 0) {
          const storeState = useAdvancedIntegrationStore.getState();
          const syncedIds = outcome.syncedProviders ?? [];
          let targetLabel = 'integrations';

          if (syncedIds.length === 1) {
            const pid = syncedIds[0];
            const acc =
              storeState.accountsByProvider[pid] ??
              (storeState.account?.providerId === pid ? storeState.account : undefined);
            const pname = getIntegrationProvider(pid)?.name ?? pid;
            targetLabel = acc?.username ? `${pname} (@${acc.username})` : pname;
          } else if (syncedIds.length > 1) {
            targetLabel = syncedIds
              .map((pid) => getIntegrationProvider(pid)?.name ?? pid)
              .join(', ');
          } else if (storeState.account?.username) {
            targetLabel = `@${storeState.account.username}`;
          }

          showToast(
            `Auto-synced ${targetLabel} · ${outcome.problemsSolved} problem${outcome.problemsSolved === 1 ? '' : 's'} marked solved.`,
            'success',
          );
        }
      });
    };

    triggerAutoSync();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerAutoSync();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [advancedUserTracker, advancedStatus, autoSyncAdvanced, showToast]);

  const header = (
    <PageHeader
      eyebrow="Advanced learning tracker"
      title={ADVANCED_DSA_TRACKER_NAME}
      description={ADVANCED_DSA_DESCRIPTION}
      actions={
        <Button
          component={NavLink}
          to="/trackers"
          variant="outlined"
          startIcon={<ArrowBackRounded fontSize="small" />}
        >
          All trackers
        </Button>
      }
    />
  );

  if (trackersStatus === 'error') {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState
          title="Could not load the advanced tracker"
          message={trackersError ?? 'Please try again.'}
          onRetry={() => void loadTrackers({ force: true })}
        />
      </div>
    );
  }

  if (ensureError) {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState
          title="Could not open the tracker"
          message={ensureError}
          onRetry={() => {
            ensureRequested.current = true;
            void openTracker();
          }}
        />
      </div>
    );
  }

  if (trackersStatus !== 'ready' || ensuring || !advancedUserTracker) {
    return (
      <div className="space-y-6">
        {header}
        <LoadingState label="Preparing your advanced tracker…" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <nav
        aria-label="Advanced DSA tracker sections"
        className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1"
      >
        {ADVANCED_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand/15 text-brand-strong'
                  : 'text-muted hover:bg-elevated hover:text-ink',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      {advancedStatus === 'error' ? (
        <ErrorState
          title="Could not load your advanced data"
          message={advancedError ?? 'Please try again.'}
          onRetry={() => void reloadAdvanced()}
        />
      ) : advancedStatus === 'ready' ? (
        <Routes>
          <Route index element={<AdvancedOverviewPage />} />
          <Route path="roadmap" element={<AdvancedRoadmapPage />} />
          <Route path="problems" element={<AdvancedProblemsPage />} />
          <Route path="problems/:problemId" element={<AdvancedProblemDetailPage />} />
          <Route path="revisions" element={<AdvancedRevisionsPage />} />
          <Route
            path="progress"
            element={
              <Suspense fallback={<LoadingState label="Loading progress analytics…" />}>
                <AdvancedProgressPage />
              </Suspense>
            }
          />
          <Route
            path="settings"
            element={
              <Suspense fallback={<LoadingState label="Loading tracker settings…" />}>
                <AdvancedSettingsPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to={ADVANCED_ROUTES.overview} replace />} />
        </Routes>
      ) : (
        <LoadingState label="Loading the advanced roadmap and progress…" />
      )}
    </div>
  );
}
