import { ShieldOutlined } from '@mui/icons-material';

import { PageHeader } from '@/components/layout/PageHeader';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { SectionCard } from '@/components/ui/SectionCard';
import { AccountActions } from '@/features/account/components/AccountActions';
import { PreferencesForm } from '@/features/account/components/PreferencesForm';
import { ProfileForm } from '@/features/account/components/ProfileForm';
import { useAccountStore } from '@/features/account/store';
import { useAuthStore } from '@/features/auth/store';

export function SettingsPage() {
  const userId = useAuthStore((state) => state.user?.id);
  const status = useAccountStore((state) => state.status);
  const error = useAccountStore((state) => state.error);
  const profile = useAccountStore((state) => state.profile);
  const load = useAccountStore((state) => state.load);

  const retry = () => {
    if (userId) {
      void load(userId);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your profile, appearance, and workspace preferences."
      />

      {(status === 'idle' || status === 'loading') && (
        <LoadingState label="Loading your account settings…" />
      )}

      {status === 'error' && (
        <ErrorState
          title="Could not load settings"
          message={error ?? 'Please try again.'}
          onRetry={retry}
        />
      )}

      {status === 'ready' && !profile && (
        <ErrorState
          title="Profile record missing"
          message="Your profile row was not created during sign-up. Apply the database migrations and ensure the auth trigger is installed."
          onRetry={retry}
        />
      )}

      {status === 'ready' && profile && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-6">
            <SectionCard
              title="Profile"
              description="How you appear inside your TrackBase workspace."
            >
              <ProfileForm />
            </SectionCard>

            <SectionCard title="Preferences" description="Defaults shared by every tracker module.">
              <PreferencesForm />
            </SectionCard>
          </div>

          <aside className="space-y-6">
            <SectionCard title="Account" description="Your sign-in details.">
              <AccountActions />
            </SectionCard>

            <SectionCard title="Data & privacy">
              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
                  <ShieldOutlined fontSize="small" />
                </div>
                <p className="text-xs leading-5 text-muted">
                  TrackBase talks directly to Supabase using the public anon key. Row Level Security
                  policies restrict every profile, tracker, and tracker record to its owner.
                </p>
              </div>
            </SectionCard>
          </aside>
        </div>
      )}
    </div>
  );
}
