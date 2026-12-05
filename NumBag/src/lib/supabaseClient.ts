import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://kaquavbwxdgwsnxgstmz.supabase.co';

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImthcXVhdmJ3eGRnd3NueGdzdG16Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0Mzc4NjMsImV4cCI6MjExMjAxMzg2M30.WjJj128kmNM58yrxyV7PoASEdBotlSiJq7OV9VlVZ7A';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 20,
    },
  },
});
