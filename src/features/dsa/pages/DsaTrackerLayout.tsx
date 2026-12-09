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
  DSA_DESCRIPTION,
  DSA_NAV_ITEMS,
  DSA_ROUTES,
  DSA_TRACKER_ID,
  DSA_TRACKER_NAME,
} from '../constants';
import { useIntegrationStore } from '../integrations/store';
import { useDsaStore } from '../store';
import { DsaOverviewPage } from './DsaOverviewPage';
import { DsaProblemDetailPage } from './DsaProblemDetailPage';
import { DsaProblemsPage } from './DsaProblemsPage';
import { DsaRevisionsPage } from './DsaRevisionsPage';
import { DsaRoadmapPage } from './DsaRoadmapPage';

const DsaAnalyticsPage = lazy(() =>
  import('./DsaAnalyticsPage').then((module) => ({ default: module.DsaAnalyticsPage })),
);
const DsaSettingsPage = lazy(() =>
  import('./DsaSettingsPage').then((module) => ({ default: module.DsaSettingsPage })),
);

export function DsaTrackerLayout() {
  const trackersStatus = useTrackersStore((state) => state.status);
  const trackersError = useTrackersStore((state) => state.error);
  const userTrackers = useTrackersStore((state) => state.userTrackers);
  const loadTrackers = useTrackersStore((state) => state.load);
  const ensureTracker = useTrackersStore((state) => state.ensureTracker);

  const showToast = useToastStore((state) => state.show);
  const dsaStatus = useDsaStore((state) => state.status);
  const dsaError = useDsaStore((state) => state.error);
  const loadDsa = useDsaStore((state) => state.load);
  const reloadDsa = useDsaStore((state) => state.reload);
  const autoSyncDsa = useIntegrationStore((state) => state.autoSyncIfNeeded);

  const [ensuring, setEnsuring] = useState(false);
  const [ensureError, setEnsureError] = useState<string | null>(null);
  const ensureRequested = useRef(false);

  const dsaUserTracker =
    userTrackers.find((tracker) => tracker.trackerId === DSA_TRACKER_ID) ?? null;

  const openTracker = useCallback(async () => {
    setEnsuring(true);
    setEnsureError(null);

    try {
      await ensureTracker(DSA_TRACKER_ID);
    } catch (error) {
      setEnsureError(getErrorMessage(error, 'Could not open the DSA tracker.'));
    } finally {
      setEnsuring(false);
    }
  }, [ensureTracker]);

  useEffect(() => {
    if (trackersStatus === 'idle') {
      void loadTrackers();
      return;
    }

    if (trackersStatus !== 'ready' || dsaUserTracker || ensureRequested.current) {
      return;
    }

    ensureRequested.current = true;
    void openTracker();
  }, [trackersStatus, dsaUserTracker, loadTrackers, openTracker]);

  useEffect(() => {
    if (dsaUserTracker) {
      void loadDsa(dsaUserTracker.id);
    }
  }, [dsaUserTracker, loadDsa]);

  useEffect(() => {
    if (!dsaUserTracker || dsaStatus !== 'ready') {
      return;
    }

    let cancelled = false;

    const triggerAutoSync = () => {
      void autoSyncDsa(dsaUserTracker.id).then((outcome) => {
        if (!cancelled && outcome && outcome.problemsSolved > 0) {
          const username = useIntegrationStore.getState().account?.username;
          showToast(
            `Auto-synced ${username ? `@${username}` : 'submissions'} · ${outcome.problemsSolved} problem${outcome.problemsSolved === 1 ? '' : 's'} marked solved.`,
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
  }, [dsaUserTracker, dsaStatus, autoSyncDsa, showToast]);

  const header = (
    <PageHeader
      eyebrow="Learning tracker"
      title={DSA_TRACKER_NAME}
      description={DSA_DESCRIPTION}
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
          title="Could not load the DSA tracker"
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

  if (trackersStatus !== 'ready' || ensuring || !dsaUserTracker) {
    return (
      <div className="space-y-6">
        {header}
        <LoadingState label="Preparing your DSA tracker…" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <nav
        aria-label="DSA tracker sections"
        className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1"
      >
        {DSA_NAV_ITEMS.map((item) => (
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

      {dsaStatus === 'error' ? (
        <ErrorState
          title="Could not load your DSA data"
          message={dsaError ?? 'Please try again.'}
          onRetry={() => void reloadDsa()}
        />
      ) : dsaStatus === 'ready' ? (
        <Routes>
          <Route index element={<DsaOverviewPage />} />
          <Route path="roadmap" element={<DsaRoadmapPage />} />
          <Route path="problems" element={<DsaProblemsPage />} />
          <Route path="problems/:problemId" element={<DsaProblemDetailPage />} />
          <Route path="revisions" element={<DsaRevisionsPage />} />
          <Route
            path="analytics"
            element={
              <Suspense fallback={<LoadingState label="Loading analytics…" />}>
                <DsaAnalyticsPage />
              </Suspense>
            }
          />
          <Route
            path="settings"
            element={
              <Suspense fallback={<LoadingState label="Loading tracker settings…" />}>
                <DsaSettingsPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to={DSA_ROUTES.overview} replace />} />
        </Routes>
      ) : (
        <LoadingState label="Loading roadmap and progress…" />
      )}
    </div>
  );
}
