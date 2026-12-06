import { ArrowForwardRounded, CheckCircleOutlineRounded } from '@mui/icons-material';
import { Button, Chip } from '@mui/material';
import { Link } from 'react-router-dom';

import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TrackerIcon } from '@/components/trackers/TrackerIcon';
import { cn, formatDate } from '@/lib/format';

import { TRACKER_CATEGORY_LABELS } from '../types';

import type { TrackerDefinition, TrackerModuleDefinition, UserTracker } from '../types';

interface TrackerModuleCardProps {
  module: TrackerModuleDefinition;
  definition?: TrackerDefinition;
  userTracker?: UserTracker;
  onRemove?: () => void;
  className?: string;
}

export function TrackerModuleCard({
  module,
  definition,
  userTracker,
  onRemove,
  className,
}: TrackerModuleCardProps) {
  const name = definition?.name ?? module.name;
  const description = definition?.description ?? module.description;

  return (
    <SurfaceCard
      className={cn(
        'flex h-full flex-col gap-5 transition-colors hover:border-line-strong',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/90 to-cyan-400/80 text-white shadow-lg shadow-indigo-500/10">
            <TrackerIcon name={module.icon} fontSize="small" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-ink">{name}</h3>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.12em] text-subtle">
              {TRACKER_CATEGORY_LABELS[module.category]}
            </p>
          </div>
        </div>

        <Chip
          label={userTracker ? 'Active' : 'Not started'}
          size="small"
          variant="outlined"
          color={userTracker ? 'success' : 'default'}
          className="shrink-0"
        />
      </div>

      <p className="text-sm leading-6 text-muted">{description}</p>

      <ul className="space-y-2">
        {module.features.slice(0, 3).map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-xs leading-5 text-muted">
            <CheckCircleOutlineRounded
              className="mt-0.5 shrink-0 text-brand-strong"
              fontSize="inherit"
            />
            {feature}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-subtle">
          {userTracker ? `Opened ${formatDate(userTracker.createdAt)}` : 'Ready to set up'}
        </p>

        <div className="flex items-center justify-end gap-1.5">
          {userTracker && onRemove && (
            <Button size="small" color="inherit" onClick={onRemove}>
              Remove
            </Button>
          )}
          <Button
            component={Link}
            to={module.route}
            size="small"
            variant={userTracker ? 'outlined' : 'contained'}
            endIcon={<ArrowForwardRounded fontSize="small" />}
          >
            Open
          </Button>
        </div>
      </div>
    </SurfaceCard>
  );
}
