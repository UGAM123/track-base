import { useEffect, useMemo, useState } from 'react';
import { AddRounded, GridViewRounded } from '@mui/icons-material';
import { Button } from '@mui/material';

import { PageHeader } from '@/components/layout/PageHeader';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { SectionCard } from '@/components/ui/SectionCard';
import { useToastStore } from '@/components/feedback/toast-store';
import { ActiveTrackerRow } from '@/features/trackers/components/ActiveTrackerRow';
import { TrackerModuleCard } from '@/features/trackers/components/TrackerModuleCard';
import { getTrackerModule, trackerModules } from '@/features/trackers/registry';
import { useTrackersStore } from '@/features/trackers/store';
import { getErrorMessage } from '@/lib/errors';

interface RemoveTarget {
  userTrackerId: string;
  trackerName: string;
}

export function TrackersPage() {
  const status = useTrackersStore((state) => state.status);
  const error = useTrackersStore((state) => state.error);
  const definitions = useTrackersStore((state) => state.definitions);
  const userTrackers = useTrackersStore((state) => state.userTrackers);
  const load = useTrackersStore((state) => state.load);
  const removeTracker = useTrackersStore((state) => state.removeTracker);
  const showToast = useToastStore((state) => state.show);

  const [removeTarget, setRemoveTarget] = useState<RemoveTarget | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (status === 'idle') {
      void load();
    }
  }, [status, load]);

  const definitionsById = useMemo(
    () => new Map(definitions.map((definition) => [definition.id, definition])),
    [definitions],
  );

  const activeByTrackerId = useMemo(
    () => new Map(userTrackers.map((tracker) => [tracker.trackerId, tracker])),
    [userTrackers],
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

  const handleRemove = async () => {
    if (!removeTarget) {
      return;
    }

    setRemoving(true);

    try {
      await removeTracker(removeTarget.userTrackerId);
      showToast(`${removeTarget.trackerName} removed from your workspace.`, 'success');
      setRemoveTarget(null);
    } catch (removeError) {
      showToast(getErrorMessage(removeError, 'Could not remove the tracker.'), 'error');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tracker catalog"
        title="My Trackers"
        description="Each tracker is a focused module. Open one to add it to your workspace, or remove a tracker you no longer need."
        actions={
          <Button variant="outlined" startIcon={<AddRounded />} disabled>
            More modules soon
          </Button>
        }
      />

      {status === 'error' && (
        <ErrorState
          title="Could not load trackers"
          message={error ?? 'Please try again.'}
          onRetry={() => void load({ force: true })}
        />
      )}

      {(status === 'idle' || status === 'loading') && (
        <LoadingState label="Loading the tracker catalog…" />
      )}

      {status === 'ready' && (
        <>
          <section className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Available trackers</h2>
              <p className="mt-1 text-xs text-muted">
                Implemented modules that can be added to your workspace.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {trackerModules.map((module) => (
                <TrackerModuleCard
                  key={module.id}
                  module={module}
                  definition={definitionsById.get(module.id)}
                  userTracker={activeByTrackerId.get(module.id)}
                  onRemove={() =>
                    setRemoveTarget({
                      userTrackerId: activeByTrackerId.get(module.id)?.id ?? '',
                      trackerName: definitionsById.get(module.id)?.name ?? module.name,
                    })
                  }
                />
              ))}
            </div>
          </section>

          <SectionCard
            title="Your trackers"
            description="Modules currently connected to your workspace."
            contentClassName="p-4 sm:p-5"
          >
            {activeTrackers.length === 0 ? (
              <EmptyState
                icon={<GridViewRounded fontSize="small" />}
                title="No trackers opened yet"
                description="Choose a tracker above and open it to create your private tracker workspace."
              />
            ) : (
              <div className="space-y-3">
                {activeTrackers.map(({ module, userTracker, definition }) => (
                  <ActiveTrackerRow
                    key={userTracker.id}
                    module={module}
                    definition={definition}
                    userTracker={userTracker}
                    onRemove={() =>
                      setRemoveTarget({
                        userTrackerId: userTracker.id,
                        trackerName: definition?.name ?? module.name,
                      })
                    }
                  />
                ))}
              </div>
            )}
          </SectionCard>
        </>
      )}

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove tracker?"
        description={
          <>
            <strong className="text-ink">{removeTarget?.trackerName}</strong> and all of its
            tracker-specific records will be permanently deleted. Your account and other trackers
            are not affected.
          </>
        }
        confirmLabel="Remove tracker"
        destructive
        loading={removing}
        onConfirm={() => void handleRemove()}
        onClose={() => setRemoveTarget(null)}
      />
    </div>
  );
}
