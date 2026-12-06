import { QueryStatsRounded } from '@mui/icons-material';

import { cn } from '@/lib/format';

interface LogoProps {
  compact?: boolean;
  className?: string;
}

export function Logo({ compact = false, className }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-400 to-cyan-400 shadow-lg shadow-indigo-500/20">
        <QueryStatsRounded className="text-white" fontSize="small" />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[15px] font-semibold tracking-tight text-ink">TrackBase</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">
            Personal tracking
          </p>
        </div>
      )}
    </div>
  );
}
