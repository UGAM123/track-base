import { useEffect } from 'react';

import { useAuthStore } from '@/features/auth/store';
import { useAccountStore } from '@/features/account/store';
import { useTrackersStore } from '@/features/trackers/store';
import { useThemeStore } from '@/app/theme/store';

import type { ReactNode } from 'react';

/**
 * Loads the data that is scoped to the signed-in user and clears it on
 * sign-out. Keeping this in one place avoids every page owning auth lifecycle
 * logic.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const userId = useAuthStore((state) => state.user?.id);

  const loadAccount = useAccountStore((state) => state.load);
  const resetAccount = useAccountStore((state) => state.reset);
  const loadTrackers = useTrackersStore((state) => state.load);
  const resetTrackers = useTrackersStore((state) => state.reset);

  const settingsTheme = useAccountStore((state) => state.settings.theme);
  const setThemeMode = useThemeStore((state) => state.setMode);

  useEffect(() => {
    if (status === 'authenticated' && userId) {
      void loadAccount(userId);
      void loadTrackers();
      return;
    }

    if (status === 'unauthenticated') {
      resetAccount();
      resetTrackers();
    }
  }, [status, userId, loadAccount, loadTrackers, resetAccount, resetTrackers]);

  useEffect(() => {
    if (status === 'authenticated') {
      setThemeMode(settingsTheme);
    }
  }, [settingsTheme, setThemeMode, status]);

  return children;
}
