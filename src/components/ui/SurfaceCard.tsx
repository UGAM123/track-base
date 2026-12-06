import { cn } from '@/lib/format';

import type { HTMLAttributes, ReactNode } from 'react';

interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
}

export function SurfaceCard({ children, padded = true, className, ...props }: SurfaceCardProps) {
  return (
    <div
      className={cn('rounded-2xl border border-line bg-surface', padded && 'p-5 sm:p-6', className)}
      {...props}
    >
      {children}
    </div>
  );
}
