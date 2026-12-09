import {
  BoltRounded,
  CheckCircleRounded,
  LibraryBooksRounded,
  ReplayRounded,
} from '@mui/icons-material';

import { StatCard } from '@/components/ui/StatCard';

import type { AdvancedProgressTotals } from '../lib/progress';

interface AdvancedStatsGridProps {
  totals: AdvancedProgressTotals;
}

export function AdvancedStatsGrid({ totals }: AdvancedStatsGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Total problems"
        value={totals.total}
        icon={<LibraryBooksRounded fontSize="small" />}
        hint="Across all seven advanced phases"
      />
      <StatCard
        label="Solved"
        value={totals.solved}
        icon={<CheckCircleRounded fontSize="small" />}
        tone="success"
        hint={`${totals.solvedPercent}% of the advanced library`}
      />
      <StatCard
        label="Attempted"
        value={totals.attempted}
        icon={<BoltRounded fontSize="small" />}
        tone="warning"
        hint="Problems in progress"
      />
      <StatCard
        label="Needs revision"
        value={totals.needsRevision}
        icon={<ReplayRounded fontSize="small" />}
        tone="brand"
        hint={`${totals.pending} not started`}
      />
    </div>
  );
}
