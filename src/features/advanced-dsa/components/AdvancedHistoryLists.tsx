import { EventRepeatRounded, HistoryRounded } from '@mui/icons-material';
import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateTime } from '@/lib/format';

import { ADVANCED_REVISION_OUTCOME_LABELS, ADVANCED_ROUTES } from '../constants';
import { classifyRevision } from '../lib/revision-schedule';

import type { ReactNode } from 'react';
import type { AdvancedActivityItem, AdvancedRevision } from '../types';

const bucketStyles = {
  overdue: 'border-danger/25 bg-danger/10 text-danger',
  today: 'border-warning/25 bg-warning/10 text-warning',
  upcoming: 'border-brand/25 bg-brand/10 text-brand-strong',
} as const;

const bucketLabels = {
  overdue: 'Overdue',
  today: 'Due today',
  upcoming: 'Upcoming',
} as const;

export function AdvancedActivityList({ items }: { items: AdvancedActivityItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="No activity yet"
        description="Log an attempt or complete a revision to build your history."
      />
    );
  }

  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-brand-strong">
            {item.type === 'attempt' ? (
              <HistoryRounded fontSize="small" />
            ) : (
              <EventRepeatRounded fontSize="small" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <Link
              to={`${ADVANCED_ROUTES.problems}/${item.problemId}`}
              className="block truncate text-sm font-medium text-ink hover:text-brand-strong"
            >
              {item.problemTitle}
            </Link>
            <p className="mt-0.5 text-xs text-muted">{item.label}</p>
          </div>
          <time
            dateTime={item.timestamp}
            className="shrink-0 text-right text-[11px] leading-5 text-subtle"
          >
            {formatDateTime(item.timestamp)}
          </time>
        </li>
      ))}
    </ul>
  );
}

interface AdvancedScheduledRevisionListProps {
  revisions: AdvancedRevision[];
  problemTitles: Map<string, string>;
  emptyTitle?: string;
  emptyDescription?: string;
  renderAction?: (revision: AdvancedRevision) => ReactNode;
}

export function AdvancedScheduledRevisionList({
  revisions,
  problemTitles,
  emptyTitle = 'No upcoming revisions',
  emptyDescription = 'Solve an advanced problem and it will enter the revision schedule automatically.',
  renderAction,
}: AdvancedScheduledRevisionListProps) {
  if (revisions.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <ul className="divide-y divide-line">
      {revisions.map((revision) => {
        const bucket = classifyRevision(revision.dueAt);

        return (
          <li
            key={revision.id}
            className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <Link
                to={`${ADVANCED_ROUTES.problems}/${revision.problemId}`}
                className="block truncate text-sm font-medium text-ink hover:text-brand-strong"
              >
                {problemTitles.get(revision.problemId) ?? 'Unknown problem'}
              </Link>
              <p className="mt-0.5 text-xs text-muted">
                Due {formatDateTime(revision.dueAt)} · day {revision.intervalIndex + 1} ·{' '}
                {revision.intervalDays}d interval
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${bucketStyles[bucket]}`}
              >
                {bucketLabels[bucket]}
              </span>
              {renderAction?.(revision)}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

interface AdvancedRevisionHistoryListProps {
  revisions: AdvancedRevision[];
  problemTitles: Map<string, string>;
}

export function AdvancedRevisionHistoryList({
  revisions,
  problemTitles,
}: AdvancedRevisionHistoryListProps) {
  if (revisions.length === 0) {
    return (
      <EmptyState
        title="No revision history"
        description="Completed and skipped revisions will appear here."
      />
    );
  }

  return (
    <ul className="divide-y divide-line">
      {revisions.map((revision) => (
        <li
          key={revision.id}
          className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
        >
          <div className="min-w-0">
            <Link
              to={`${ADVANCED_ROUTES.problems}/${revision.problemId}`}
              className="block truncate text-sm font-medium text-ink hover:text-brand-strong"
            >
              {problemTitles.get(revision.problemId) ?? 'Unknown problem'}
            </Link>
            <p className="mt-0.5 text-xs text-muted">
              {revision.status === 'skipped'
                ? 'Skipped'
                : revision.outcome
                  ? ADVANCED_REVISION_OUTCOME_LABELS[revision.outcome]
                  : 'Completed'}
              {revision.completedAt ? ` · ${formatDateTime(revision.completedAt)}` : ''}
            </p>
          </div>
          <span className="shrink-0 text-[11px] text-subtle">
            {revision.intervalDays}d interval
          </span>
        </li>
      ))}
    </ul>
  );
}
