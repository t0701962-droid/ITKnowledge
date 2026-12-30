import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  || import.meta.env.VITE_SUPABASE_ANON_KEY;

const validSupabaseUrl = (() => {
  try {
    const url = new URL(supabaseUrl);
    return ['http:', 'https:'].includes(url.protocol) ? url.toString().replace(/\/$/, '') : null;
  } catch {
    return null;
  }
})();

// If env vars are missing the client is null; all callers must guard with isSupabaseConfigured().
export const isSupabaseConfigured = !!(validSupabaseUrl && supabasePublicKey);

export const supabase = isSupabaseConfigured
  ? createClient(validSupabaseUrl, supabasePublicKey)
  : null;
