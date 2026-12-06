import { ErrorOutlineRounded } from '@mui/icons-material';
import { Button } from '@mui/material';

import { SurfaceCard } from './SurfaceCard';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
}: ErrorStateProps) {
  return (
    <SurfaceCard className="flex flex-col items-start gap-4 border-danger/20 p-6 sm:flex-row sm:items-center">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
        <ErrorOutlineRounded fontSize="small" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-muted">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outlined" size="small" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </SurfaceCard>
  );
}
