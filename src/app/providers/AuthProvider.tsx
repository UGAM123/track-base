import { useEffect } from 'react';

import { env } from '@/lib/env';
import { supabase } from '@/services/supabase/client';
import { useAuthStore } from '@/features/auth/store';

import type { ReactNode } from 'react';

/**
 * Keeps the Zustand auth store in sync with Supabase's session lifecycle.
 * A single subscription lives at the top of the tree.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const setSession = useAuthStore((state) => state.setSession);

  useEffect(() => {
    if (!env.isSupabaseConfigured) {
      setSession(null);
      return;
    }

    let active = true;
    let eventReceived = false;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      eventReceived = true;
      if (active) {
        setSession(session);
      }
    });

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || eventReceived) {
          return;
        }

        if (error) {
          setSession(null);
          useAuthStore.getState().setError('Could not restore your session. Please sign in again.');
          return;
        }

        setSession(data.session);
      })
      .catch(() => {
        if (active) {
          setSession(null);
        }
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [setSession]);

  return children;
}
