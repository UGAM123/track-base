import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errors';
import { useAuthStore } from '@/features/auth/store';

import {
  getProfile,
  getUserSettings,
  updateProfile as updateProfileRequest,
  updateUserSettings as updateUserSettingsRequest,
} from './api';
import { DEFAULT_USER_SETTINGS } from './types';

import type { Profile, ProfileUpdate, UserSettings, UserSettingsUpdate } from './types';

interface AccountState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  profile: Profile | null;
  settings: UserSettings;
  error: string | null;
  loadedUserId: string | null;
  load: (userId: string) => Promise<void>;
  reset: () => void;
  saveProfile: (patch: ProfileUpdate) => Promise<void>;
  saveSettings: (patch: UserSettingsUpdate) => Promise<void>;
}

export const useAccountStore = create<AccountState>()((set, get) => ({
  status: 'idle',
  profile: null,
  settings: DEFAULT_USER_SETTINGS,
  error: null,
  loadedUserId: null,

  load: async (userId) => {
    if (get().status === 'loading') {
      return;
    }

    set({ status: 'loading', error: null });

    try {
      const [profile, settings] = await Promise.all([getProfile(userId), getUserSettings(userId)]);

      set({
        status: 'ready',
        profile,
        settings: settings ?? DEFAULT_USER_SETTINGS,
        loadedUserId: userId,
        error: null,
      });
    } catch (error) {
      set({
        status: 'error',
        error: getErrorMessage(error, 'Could not load your account details.'),
      });
    }
  },

  reset: () => {
    set({
      status: 'idle',
      profile: null,
      settings: DEFAULT_USER_SETTINGS,
      error: null,
      loadedUserId: null,
    });
  },

  saveProfile: async (patch) => {
    const userId = useAuthStore.getState().user?.id;

    if (!userId) {
      throw new Error('You must be signed in to update your profile.');
    }

    const profile = await updateProfileRequest(userId, patch);
    set({ profile });
  },

  saveSettings: async (patch) => {
    const userId = useAuthStore.getState().user?.id;

    if (!userId) {
      throw new Error('You must be signed in to update your preferences.');
    }

    const settings = await updateUserSettingsRequest(userId, patch);
    set({ settings });
  },
}));
