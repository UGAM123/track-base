import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { RegisterForm } from '@/features/auth/components/RegisterForm';

export function RegisterPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-strong">
          Create your workspace
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          Start with one tracker
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Create your account, then choose the trackers that fit what you are working toward.
        </p>
      </div>

      <SurfaceCard className="p-5 sm:p-6">
        <RegisterForm />
      </SurfaceCard>

      <p className="text-center text-[11px] leading-5 text-subtle">
        Your trackers and progress stay private to your account.
      </p>
    </div>
  );
}
