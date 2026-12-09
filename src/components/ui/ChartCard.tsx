import { EmptyState } from './EmptyState';
import { SectionCard } from './SectionCard';

import type { ReactNode } from 'react';

interface ChartCardProps {
  title: string;
  description?: string;
  action?: ReactNode;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Shared dashboard frame for charts. Keeps chart titles, actions, and empty
 * states consistent across tracker analytics pages.
 */
export function ChartCard({
  title,
  description,
  action,
  isEmpty = false,
  emptyTitle = 'Not enough data yet',
  emptyDescription = 'Log some activity to unlock this chart.',
  children,
  className,
}: ChartCardProps) {
  return (
    <SectionCard
      title={title}
      description={description}
      action={action}
      className={className}
      contentClassName="p-4 sm:p-5"
    >
      {isEmpty ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="min-w-0" role="img" aria-label={title}>
          {children}
        </div>
      )}
    </SectionCard>
  );
}
