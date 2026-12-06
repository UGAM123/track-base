import { ArrowForwardRounded } from '@mui/icons-material';
import { Button, Chip } from '@mui/material';
import { Link } from 'react-router-dom';

import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TrackerIcon } from '@/components/trackers/TrackerIcon';
import { formatDate } from '@/lib/format';

import { TRACKER_CATEGORY_LABELS } from '../types';

import type { TrackerDefinition, TrackerModuleDefinition, UserTracker } from '../types';

interface ActiveTrackerRowProps {
  module: TrackerModuleDefinition;
  definition?: TrackerDefinition;
  userTracker: UserTracker;
  onRemove?: () => void;
}

export function ActiveTrackerRow({
  module,
  definition,
  userTracker,
  onRemove,
}: ActiveTrackerRowProps) {
  return (
    <SurfaceCard className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-elevated text-brand-strong">
          <TrackerIcon name={module.icon} fontSize="small" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">
            {definition?.name ?? module.name}
          </p>
          <p className="mt-0.5 text-[11px] text-subtle">
            {TRACKER_CATEGORY_LABELS[module.category]} · Opened {formatDate(userTracker.createdAt)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-auto">
        <Chip label="Active" size="small" variant="outlined" color="success" />
        {onRemove && (
          <Button size="small" color="inherit" onClick={onRemove}>
            Remove
          </Button>
        )}
        <Button
          component={Link}
          to={module.route}
          size="small"
          endIcon={<ArrowForwardRounded fontSize="small" />}
        >
          Open
        </Button>
      </div>
    </SurfaceCard>
  );
}
