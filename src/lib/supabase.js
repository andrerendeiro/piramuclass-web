import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const chave = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const faltamVariaveis =
  !url ||
  !chave ||
  url.includes('seuprojeto') ||
  chave.startsWith('eyJhbGciOi...');

export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  chave || 'placeholder',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);