import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

/**
 * Used only for admin Google sign-in; every other call goes through the booking API.
 * null when the env vars are missing, so the app still runs and the Google button stays hidden.
 */
export const supabase = url && key ? createClient(url, key) : null;
