import { createClient } from '@supabase/supabase-js';

import { env } from '@/lib/env';

import type { Database } from './database.types';

/**
 * The app is gated on `env.isSupabaseConfigured` before it renders the router,
 * so these placeholders are only used during module evaluation (tests/builds)
 * and never for a real request.
 */
const FALLBACK_URL = 'https://placeholder.supabase.co';
const FALLBACK_ANON_KEY = 'placeholder-anon-key';

export const supabase = createClient<Database>(
  env.supabaseUrl || FALLBACK_URL,
  env.supabaseAnonKey || FALLBACK_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
