import { useMemo } from 'react';
import {
  ArrowForwardRounded,
  CalendarMonthRounded,
  ExtensionRounded,
  GridViewRounded,
  InsightsRounded,
  LayersRounded,
} from '@mui/icons-material';
import { Button } from '@mui/material';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TrackerIcon } from '@/components/trackers/TrackerIcon';
import { useAccountStore } from '@/features/account/store';
import { useAuthStore } from '@/features/auth/store';
import { ActiveTrackerRow } from '@/features/trackers/components/ActiveTrackerRow';
import { getTrackerModule, trackerModules } from '@/features/trackers/registry';
import { useTrackersStore } from '@/features/trackers/store';
import { formatDate, getDisplayName, pluralize } from '@/lib/format';

export function DashboardPage() {
  const userId = useAuthStore((state) => state.user?.id);
  const email = useAuthStore((state) => state.user?.email);
  const profile = useAccountStore((state) => state.profile);
  const accountStatus = useAccountStore((state) => state.status);
  const loadAccount = useAccountStore((state) => state.load);

  const trackersStatus = useTrackersStore((state) => state.status);
  const trackersError = useTrackersStore((state) => state.error);
  const definitions = useTrackersStore((state) => state.definitions);
  const userTrackers = useTrackersStore((state) => state.userTrackers);
  const loadTrackers = useTrackersStore((state) => state.load);

  const displayName = getDisplayName(profile, email);
  const firstName = displayName.split(' ')[0] ?? displayName;

  const definitionsById = useMemo(
    () => new Map(definitions.map((definition) => [definition.id, definition])),
    [definitions],
  );

  const activeTrackers = useMemo(
    () =>
      userTrackers.flatMap((userTracker) => {
        const module = getTrackerModule(userTracker.trackerId);
        return module
          ? [
              {
                module,
                userTracker,
                definition: definitionsById.get(userTracker.trackerId),
              },
            ]
          : [];
      }),
    [definitionsById, userTrackers],
  );

  const loading =
    accountStatus === 'idle' ||
    accountStatus === 'loading' ||
    trackersStatus === 'idle' ||
    trackersStatus === 'loading';

  const error =
    accountStatus === 'error'
      ? 'Could not load your account details.'
      : trackersStatus === 'error'
        ? (trackersError ?? 'Could not load your trackers.')
        : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="A single view of your workspace, active trackers, and available modules."
      />

      {loading && <LoadingState label="Loading your workspace…" />}

      {error && (
        <ErrorState
          title="Could not load the dashboard"
          message={error}
          onRetry={() => {
            if (userId) {
              void loadAccount(userId);
            }
            void loadTrackers({ force: true });
          }}
        />
      )}

      {!loading && !error && (
        <>
          <SurfaceCard className="auth-glow relative overflow-hidden border-brand/20 p-6 sm:p-8">
            <div className="relative z-10 max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-strong">
                Workspace overview
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Welcome back, {firstName}.
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted">
                TrackBase is a collection of focused tracker modules sharing one account and one
                workspace. Start with the DSA Learning Tracker, then grow your system as new modules
                are added.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button
                  component={Link}
                  to="/trackers"
                  variant="contained"
                  endIcon={<ArrowForwardRounded fontSize="small" />}
                >
                  Browse trackers
                </Button>
                <Button component={Link} to="/settings" variant="outlined">
                  Workspace settings
                </Button>
              </div>
            </div>

            <InsightsRounded
              className="pointer-events-none absolute -bottom-8 -right-4 hidden text-brand/10 sm:block"
              sx={{ fontSize: 170 }}
            />
          </SurfaceCard>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Active trackers"
              value={activeTrackers.length}
              hint={`${activeTrackers.length} ${pluralize(activeTrackers.length, 'module')} connected to your workspace`}
              icon={<GridViewRounded fontSize="small" />}
              tone="brand"
            />
            <StatCard
              label="Available modules"
              value={trackerModules.length}
              hint="Implemented and ready to open"
              icon={<ExtensionRounded fontSize="small" />}
              tone="neutral"
            />
            <StatCard
              label="Tracker catalog"
              value={definitions.length}
              hint="Registered in the shared database"
              icon={<LayersRounded fontSize="small" />}
              tone="neutral"
            />
            <StatCard
              label="Member since"
              value={
                profile
                  ? formatDate(profile.createdAt, {
                      month: 'short',
                      year: 'numeric',
                      day: undefined,
                    })
                  : '—'
              }
              hint="Your TrackBase workspace age"
              icon={<CalendarMonthRounded fontSize="small" />}
              tone="neutral"
            />
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <SectionCard
              title="Your trackers"
              description="Open modules with data connected to your account."
              action={
                <Button component={Link} to="/trackers" size="small" color="inherit">
                  Manage
                </Button>
              }
              contentClassName="p-4 sm:p-5"
            >
              {activeTrackers.length === 0 ? (
                <EmptyState
                  icon={<GridViewRounded fontSize="small" />}
                  title="Your workspace is ready"
                  description="Open the DSA Learning Tracker to create your first private tracker."
                  action={
                    <Button component={Link} to="/trackers" variant="contained" size="small">
                      Browse trackers
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {activeTrackers.map(({ module, userTracker, definition }) => (
                    <ActiveTrackerRow
                      key={userTracker.id}
                      module={module}
                      userTracker={userTracker}
                      definition={definition}
                    />
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Available modules"
              description="Focused trackers, independently built."
            >
              <div className="space-y-3">
                {trackerModules.map((module) => {
                  const definition = definitionsById.get(module.id);

                  return (
                    <Link
                      key={module.id}
                      to={module.route}
                      className="group flex items-start gap-3 rounded-xl border border-line bg-elevated/40 p-3.5 transition-colors hover:border-line-strong hover:bg-elevated"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand-strong">
                        <TrackerIcon name={module.icon} fontSize="small" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">
                          {definition?.name ?? module.name}
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-muted">{module.summary}</p>
                      </div>
                      <ArrowForwardRounded
                        fontSize="small"
                        className="mt-1 shrink-0 text-subtle transition-colors group-hover:text-brand-strong"
                      />
                    </Link>
                  );
                })}
              </div>

              <p className="mt-4 border-t border-line pt-4 text-xs leading-5 text-subtle">
                New tracker types can be added as independent modules without changing the core
                platform.
              </p>
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}
