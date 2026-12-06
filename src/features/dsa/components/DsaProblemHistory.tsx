import { Chip } from '@mui/material';

import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateTime } from '@/lib/format';

import { DSA_ATTEMPT_OUTCOME_LABELS, DSA_REVISION_OUTCOME_LABELS } from '../constants';

import type { DsaAttempt, DsaRevision } from '../types';

export function DsaAttemptHistory({ attempts }: { attempts: DsaAttempt[] }) {
  if (attempts.length === 0) {
    return (
      <EmptyState
        title="No attempts logged"
        description="Log an attempt to start a history of what you tried and when."
      />
    );
  }

  return (
    <ul className="divide-y divide-line">
      {attempts.map((attempt) => (
        <li key={attempt.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Chip
              size="small"
              variant="outlined"
              color={
                attempt.outcome === 'solved'
                  ? 'success'
                  : attempt.outcome === 'needs_revision'
                    ? 'warning'
                    : 'primary'
              }
              label={DSA_ATTEMPT_OUTCOME_LABELS[attempt.outcome]}
              sx={{ height: 22, fontSize: '0.6875rem' }}
            />
            <time dateTime={attempt.attemptedAt} className="text-[11px] text-subtle">
              {formatDateTime(attempt.attemptedAt)}
            </time>
          </div>
          {attempt.notes && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{attempt.notes}</p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function DsaRevisionHistory({ revisions }: { revisions: DsaRevision[] }) {
  if (revisions.length === 0) {
    return (
      <EmptyState
        title="No revisions yet"
        description="Scheduled and completed spaced-repetition reviews will appear here."
      />
    );
  }

  return (
    <ul className="divide-y divide-line">
      {revisions.map((revision) => (
        <li key={revision.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Chip
                size="small"
                variant="outlined"
                label={revision.status === 'completed' ? 'Completed' : revision.status}
                sx={{ height: 22, fontSize: '0.6875rem', textTransform: 'capitalize' }}
              />
              {revision.outcome && (
                <Chip
                  size="small"
                  color={
                    revision.outcome === 'good' || revision.outcome === 'easy'
                      ? 'success'
                      : revision.outcome === 'hard'
                        ? 'warning'
                        : 'default'
                  }
                  variant="outlined"
                  label={DSA_REVISION_OUTCOME_LABELS[revision.outcome]}
                  sx={{ height: 22, fontSize: '0.6875rem' }}
                />
              )}
            </div>
            <span className="text-[11px] text-subtle">
              {revision.intervalDays}d interval · day {revision.intervalIndex + 1}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-muted">
            {revision.status === 'completed' && revision.completedAt
              ? `Completed ${formatDateTime(revision.completedAt)}`
              : `Due ${formatDateTime(revision.dueAt)}`}
          </p>
          {revision.notes && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">
              {revision.notes}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
