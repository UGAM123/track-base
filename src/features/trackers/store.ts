import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errors';
import { useAuthStore } from '@/features/auth/store';

import {
  deleteUserTracker,
  ensureUserTracker,
  listTrackerDefinitions,
  listUserTrackers,
} from './api';

import type { TrackerDefinition, UserTracker } from './types';

interface TrackersState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  definitions: TrackerDefinition[];
  userTrackers: UserTracker[];
  error: string | null;
  load: (options?: { force?: boolean }) => Promise<void>;
  ensureTracker: (trackerId: string) => Promise<UserTracker>;
  removeTracker: (userTrackerId: string) => Promise<void>;
  reset: () => void;
}

export const useTrackersStore = create<TrackersState>()((set, get) => ({
  status: 'idle',
  definitions: [],
  userTrackers: [],
  error: null,

  load: async (options) => {
    if (get().status === 'loading') {
      return;
    }

    if (get().status === 'ready' && !options?.force) {
      return;
    }

    set({ status: 'loading', error: null });

    try {
      const [definitions, userTrackers] = await Promise.all([
        listTrackerDefinitions(),
        listUserTrackers(),
      ]);

      set({
        status: 'ready',
        definitions,
        userTrackers,
        error: null,
      });
    } catch (error) {
      set({
        status: 'error',
        error: getErrorMessage(error, 'Could not load your trackers.'),
      });
    }
  },

  ensureTracker: async (trackerId) => {
    const userId = useAuthStore.getState().user?.id;

    if (!userId) {
      throw new Error('You must be signed in to open a tracker.');
    }

    const tracker = await ensureUserTracker(userId, trackerId);

    set((state) => {
      const exists = state.userTrackers.some((item) => item.id === tracker.id);
      return {
        userTrackers: exists
          ? state.userTrackers.map((item) => (item.id === tracker.id ? tracker : item))
          : [tracker, ...state.userTrackers],
      };
    });

    return tracker;
  },

  removeTracker: async (userTrackerId) => {
    await deleteUserTracker(userTrackerId);
    set((state) => ({
      userTrackers: state.userTrackers.filter((item) => item.id !== userTrackerId),
    }));
  },

  reset: () => {
    set({
      status: 'idle',
      definitions: [],
      userTrackers: [],
      error: null,
    });
  },
}));
