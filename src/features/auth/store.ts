import { create } from 'zustand';

import { getErrorMessage } from '@/lib/errors';
import { supabase } from '@/services/supabase/client';

import type { Session, User } from '@supabase/supabase-js';

type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated';

interface SignUpInput {
  displayName: string;
  email: string;
  password: string;
}

interface AuthState {
  status: AuthStatus;
  user: User | null;
  session: Session | null;
  error: string | null;
  setSession: (session: Session | null) => void;
  setError: (error: string | null) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ requiresEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

function statusForSession(session: Session | null): AuthStatus {
  return session ? 'authenticated' : 'unauthenticated';
}

export const useAuthStore = create<AuthState>()((set) => ({
  status: 'initializing',
  user: null,
  session: null,
  error: null,

  setSession: (session) => {
    set({
      session,
      user: session?.user ?? null,
      status: statusForSession(session),
      error: null,
    });
  },

  setError: (error) => set({ error }),

  signIn: async (email, password) => {
    set({ error: null });

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      const message = getErrorMessage(error, 'Could not sign in.');
      set({ error: message });
      throw new Error(message);
    }

    set({
      session: data.session,
      user: data.user,
      status: statusForSession(data.session),
      error: null,
    });
  },

  signUp: async ({ displayName, email, password }) => {
    set({ error: null });

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          display_name: displayName.trim(),
        },
      },
    });

    if (error) {
      const message = getErrorMessage(error, 'Could not create your account.');
      set({ error: message });
      throw new Error(message);
    }

    set({
      session: data.session,
      user: data.user,
      status: statusForSession(data.session),
      error: null,
    });

    return { requiresEmailConfirmation: !data.session };
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new Error(getErrorMessage(error, 'Could not sign out.'));
    }

    set({
      session: null,
      user: null,
      status: 'unauthenticated',
      error: null,
    });
  },
}));
