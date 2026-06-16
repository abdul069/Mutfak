import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Of de app correct geconfigureerd is. We laten de app niet crashen wanneer
 * env-vars ontbreken; in plaats daarvan toont de UI een duidelijke melding.
 */
export const isSupabaseConfigured = Boolean(url && anonKey);

if (!isSupabaseConfigured) {
  console.warn(
    '[MUTFAK] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY ontbreken. ' +
      'Kopieer .env.example naar .env en vul je Supabase-gegevens in.',
  );
}

export const supabase = createClient(
  url ?? 'http://localhost:54321',
  anonKey ?? 'public-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
