import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { LoginForm } from '@/features/auth/components/LoginForm';

export function LoginPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-strong">
          Welcome back
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          Sign in to TrackBase
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Pick up where you left off and keep your tracking system moving.
        </p>
      </div>

      <SurfaceCard className="p-5 sm:p-6">
        <LoginForm />
      </SurfaceCard>

      <p className="text-center text-[11px] leading-5 text-subtle">
        Sessions are managed by Supabase Auth and protected with Row Level Security.
      </p>
    </div>
  );
}
