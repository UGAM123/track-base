import {
  BoltRounded,
  CheckCircleRounded,
  LibraryBooksRounded,
  PendingActionsRounded,
} from '@mui/icons-material';

import { StatCard } from '@/components/ui/StatCard';

import type { DsaProgressTotals } from '../lib/progress';

interface DsaStatsGridProps {
  totals: DsaProgressTotals;
}

export function DsaStatsGrid({ totals }: DsaStatsGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Total problems"
        value={totals.total}
        icon={<LibraryBooksRounded fontSize="small" />}
        hint="Across every roadmap topic"
      />
      <StatCard
        label="Solved"
        value={totals.solved}
        icon={<CheckCircleRounded fontSize="small" />}
        tone="success"
        hint={`${totals.solvedPercent}% of the roadmap`}
      />
      <StatCard
        label="Attempted"
        value={totals.attempted}
        icon={<BoltRounded fontSize="small" />}
        tone="warning"
        hint={
          totals.needsRevision > 0
            ? `${totals.needsRevision} more need revision`
            : 'Problems in progress'
        }
      />
      <StatCard
        label="Pending"
        value={totals.pending}
        icon={<PendingActionsRounded fontSize="small" />}
        tone="neutral"
        hint="Not started yet"
      />
    </div>
  );
}
