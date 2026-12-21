import { NextResponse } from 'next/server';
import { isUsernameAvailable, normalizeUsername } from '@/lib/db/store';
import { getCurrentUser } from '@/lib/auth';
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  isSupabaseConfigured,
} from '@/lib/db/supabase';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get('username') || '';
  const normalized = normalizeUsername(raw);
  if (normalized.length < 3) {
    return NextResponse.json({ available: false, reason: 'Minimum 3 characters.' });
  }
  const user = await getCurrentUser();

  if (isSupabaseConfigured()) {
    const client = createSupabaseAdminClient() || (await createSupabaseServerClient());
    if (client) {
      const { data } = await client
        .from('profiles')
        .select('id')
        .eq('username', normalized)
        .maybeSingle();
      const available = !data || data.id === user?.id;
      return NextResponse.json({
        available,
        normalized,
        reason: available ? null : 'Username is already taken.',
      });
    }
  }

  const available = await isUsernameAvailable(normalized, user?.id);
  return NextResponse.json({
    available,
    normalized,
    reason: available ? null : 'Username is already taken.',
  });
}
