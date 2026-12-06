import { Suspense } from 'react';
import { CheckCircleOutlineRounded } from '@mui/icons-material';
import { Outlet } from 'react-router-dom';

import { Logo } from '@/components/brand/Logo';
import { LoadingState } from '@/components/ui/LoadingState';

const highlights = [
  {
    title: 'Modular by default',
    description: 'Focused trackers share one account, workspace, and design language.',
  },
  {
    title: 'Private by design',
    description: 'Every row is protected by Supabase Row Level Security.',
  },
  {
    title: 'Built for momentum',
    description: 'Clean overviews and low-friction logging keep the habit visible.',
  },
];

export function AuthLayout() {
  return (
    <div className="auth-glow relative min-h-screen overflow-hidden bg-canvas">
      <div className="relative z-10 grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="hidden border-r border-line/70 px-10 py-10 lg:flex lg:flex-col lg:justify-between xl:px-14 xl:py-12">
          <Logo />

          <div className="max-w-lg">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-strong">
              Personal tracking, composed
            </p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-ink xl:text-4xl">
              One workspace for everything you are working toward.
            </h2>
            <p className="mt-4 text-sm leading-6 text-muted">
              TrackBase grows with you. Start with the DSA Learning Tracker, then add focused
              modules for projects, certifications, reading, and goals.
            </p>
          </div>

          <div className="space-y-3">
            {highlights.map((item) => (
              <div key={item.title} className="flex gap-3">
                <CheckCircleOutlineRounded className="mt-0.5 text-brand-strong" fontSize="small" />
                <div>
                  <p className="text-sm font-medium text-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-5 text-muted">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <main className="flex min-h-screen flex-col px-5 py-7 sm:px-10">
          <div className="lg:hidden">
            <Logo />
          </div>

          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-md">
              <Suspense fallback={<LoadingState label="Loading…" />}>
                <Outlet />
              </Suspense>
            </div>
          </div>

          <p className="text-center text-[11px] text-subtle">
            Your data is stored in your own Supabase project.
          </p>
        </main>
      </div>
    </div>
  );
}
