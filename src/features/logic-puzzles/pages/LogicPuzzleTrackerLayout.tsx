import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowBackRounded } from '@mui/icons-material';
import { Button } from '@mui/material';
import { Navigate, NavLink, Route, Routes } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { useTrackersStore } from '@/features/trackers/store';
import { getErrorMessage } from '@/lib/errors';
import { cn } from '@/lib/format';

import {
  LOGIC_PUZZLE_DESCRIPTION,
  LOGIC_PUZZLE_NAV_ITEMS,
  LOGIC_PUZZLE_ROUTES,
  LOGIC_PUZZLE_TRACKER_ID,
  LOGIC_PUZZLE_TRACKER_NAME,
} from '../constants';
import { useLogicPuzzleStore } from '../store';
import { LogicAttemptsPage } from './LogicAttemptsPage';
import { LogicCategoriesPage } from './LogicCategoriesPage';
import { LogicOverviewPage } from './LogicOverviewPage';
import { LogicPuzzleDetailPage } from './LogicPuzzleDetailPage';
import { LogicPuzzleLibraryPage } from './LogicPuzzleLibraryPage';
import { LogicRevisionsPage } from './LogicRevisionsPage';

const LogicProgressPage = lazy(() =>
  import('./LogicProgressPage').then((module) => ({ default: module.LogicProgressPage })),
);

export function LogicPuzzleTrackerLayout() {
  const trackersStatus = useTrackersStore((state) => state.status);
  const trackersError = useTrackersStore((state) => state.error);
  const userTrackers = useTrackersStore((state) => state.userTrackers);
  const loadTrackers = useTrackersStore((state) => state.load);
  const ensureTracker = useTrackersStore((state) => state.ensureTracker);

  const logicStatus = useLogicPuzzleStore((state) => state.status);
  const logicError = useLogicPuzzleStore((state) => state.error);
  const loadLogic = useLogicPuzzleStore((state) => state.load);
  const reloadLogic = useLogicPuzzleStore((state) => state.reload);

  const [ensuring, setEnsuring] = useState(false);
  const [ensureError, setEnsureError] = useState<string | null>(null);
  const ensureRequested = useRef(false);

  const logicUserTracker =
    userTrackers.find((tracker) => tracker.trackerId === LOGIC_PUZZLE_TRACKER_ID) ?? null;

  const openTracker = useCallback(async () => {
    setEnsuring(true);
    setEnsureError(null);

    try {
      await ensureTracker(LOGIC_PUZZLE_TRACKER_ID);
    } catch (error) {
      setEnsureError(getErrorMessage(error, 'Could not open the Logic Puzzle Tracker.'));
    } finally {
      setEnsuring(false);
    }
  }, [ensureTracker]);

  useEffect(() => {
    if (trackersStatus === 'idle') {
      void loadTrackers();
      return;
    }

    if (trackersStatus !== 'ready' || logicUserTracker || ensureRequested.current) {
      return;
    }

    ensureRequested.current = true;
    void openTracker();
  }, [trackersStatus, logicUserTracker, loadTrackers, openTracker]);

  useEffect(() => {
    if (logicUserTracker) {
      void loadLogic(logicUserTracker.id);
    }
  }, [logicUserTracker, loadLogic]);

  const header = (
    <PageHeader
      eyebrow="Logical reasoning tracker"
      title={LOGIC_PUZZLE_TRACKER_NAME}
      description={LOGIC_PUZZLE_DESCRIPTION}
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
          title="Could not load the Logic Puzzle Tracker"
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

  if (trackersStatus !== 'ready' || ensuring || !logicUserTracker) {
    return (
      <div className="space-y-6">
        {header}
        <LoadingState label="Preparing your Logic Puzzle Tracker…" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <nav
        aria-label="Logic Puzzle Tracker sections"
        className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1"
      >
        {LOGIC_PUZZLE_NAV_ITEMS.map((item) => (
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

      {logicStatus === 'error' ? (
        <ErrorState
          title="Could not load your logic puzzle data"
          message={logicError ?? 'Please try again.'}
          onRetry={() => void reloadLogic()}
        />
      ) : logicStatus === 'ready' ? (
        <Routes>
          <Route index element={<LogicOverviewPage />} />
          <Route path="puzzles" element={<LogicPuzzleLibraryPage />} />
          <Route path="puzzles/:puzzleId" element={<LogicPuzzleDetailPage />} />
          <Route path="categories" element={<LogicCategoriesPage />} />
          <Route path="attempts" element={<LogicAttemptsPage />} />
          <Route path="revisions" element={<LogicRevisionsPage />} />
          <Route
            path="progress"
            element={
              <Suspense fallback={<LoadingState label="Loading reasoning analytics…" />}>
                <LogicProgressPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to={LOGIC_PUZZLE_ROUTES.overview} replace />} />
        </Routes>
      ) : (
        <LoadingState label="Loading the puzzle library and your reasoning progress…" />
      )}
    </div>
  );
}
