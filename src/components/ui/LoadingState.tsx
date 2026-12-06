import { CircularProgress } from '@mui/material';

import { cn } from '@/lib/format';

interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({ label = 'Loading…', className }: LoadingStateProps) {
  return (
    <div
      className={cn(
        'flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface p-6 text-center',
        className,
      )}
      role="status"
    >
      <CircularProgress size={26} />
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}
