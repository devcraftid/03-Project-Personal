import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://kaquavbwxdgwsnxgstmz.supabase.co';

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImthcXVhdmJ3eGRnd3NueGdzdG16Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0Mzc4NjMsImV4cCI6MjExMjAxMzg2M30.WjJj128kmNM58yrxyV7PoASEdBotlSiJq7OV9VlVZ7A';

export const SESSION_STORAGE_KEY = 'numbag_session_token_v1';

export function getStoredSessionToken(): string | null {
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(SESSION_STORAGE_KEY, token);
    else localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: {
    fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      const sessionToken = getStoredSessionToken();
      if (sessionToken) {
        headers.set('x-numbag-session', sessionToken);
      }
      return fetch(input, { ...init, headers });
    },
  },
  realtime: {
    params: {
      eventsPerSecond: 20,
    },
  },
});
