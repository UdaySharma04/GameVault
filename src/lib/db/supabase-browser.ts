'use client';

import { createBrowserClient } from '@supabase/ssr';

function getBrowserSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
  )?.trim();
  if (!url || !key || !url.startsWith('http')) return null;
  return { url, key };
}

export function isBrowserSupabaseConfigured(): boolean {
  return getBrowserSupabaseConfig() !== null;
}

export function createSupabaseBrowserClient() {
  const cfg = getBrowserSupabaseConfig();
  if (!cfg) return null;
  return createBrowserClient(cfg.url, cfg.key);
}
