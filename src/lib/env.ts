/**
 * The public browser configuration.
 *
 * Only the anon/public key is ever read here. The service-role key must never
 * be shipped to the client — all privileged work is protected by RLS.
 */
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export const env = {
  supabaseUrl,
  supabaseAnonKey,
  isSupabaseConfigured: isHttpUrl(supabaseUrl) && supabaseAnonKey.length > 0,
} as const;
