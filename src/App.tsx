import { SetupRequiredPage } from '@/app/pages/SetupRequiredPage';
import { AppProviders } from '@/app/providers/AppProviders';
import { AppRouter } from '@/app/router';
import { env } from '@/lib/env';

export default function App() {
  return (
    <AppProviders>{env.isSupabaseConfigured ? <AppRouter /> : <SetupRequiredPage />}</AppProviders>
  );
}
