import { cn } from '@/lib/format';

import type { ReactNode } from 'react';

type ProgressTone = 'brand' | 'success' | 'warning' | 'danger';

interface ProgressBarProps {
  label: ReactNode;
  value: number;
  helper?: ReactNode;
  tone?: ProgressTone;
  className?: string;
}

const toneClasses: Record<ProgressTone, string> = {
  brand: 'bg-brand',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

export function ProgressBar({ label, value, helper, tone = 'brand', className }: ProgressBarProps) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0 text-sm font-medium text-ink">{label}</div>
        <div className="shrink-0 text-xs font-semibold tabular-nums text-muted">{percent}%</div>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-300', toneClasses[tone])}
          style={{ width: `${percent}%` }}
        />
      </div>
      {helper && <p className="mt-1.5 text-xs leading-5 text-muted">{helper}</p>}
    </div>
  );
}
