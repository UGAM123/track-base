import { cn } from '@/lib/format';
import { SurfaceCard } from './SurfaceCard';

import type { ReactNode } from 'react';

type StatTone = 'brand' | 'success' | 'warning' | 'neutral';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: string;
  tone?: StatTone;
}

const toneClasses: Record<StatTone, string> = {
  brand: 'bg-brand/10 text-brand-strong',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  neutral: 'bg-elevated text-muted',
};

export function StatCard({ label, value, icon, hint, tone = 'brand' }: StatCardProps) {
  return (
    <SurfaceCard className="relative overflow-hidden p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
            {label}
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">{value}</p>
        </div>
        {icon && (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
              toneClasses[tone],
            )}
          >
            {icon}
          </div>
        )}
      </div>
      {hint && <p className="mt-3 text-xs leading-5 text-muted">{hint}</p>}
    </SurfaceCard>
  );
}
