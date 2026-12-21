import { NextResponse } from 'next/server';
import { isUsernameAvailable, normalizeUsername } from '@/lib/db/store';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get('username') || '';
  const normalized = normalizeUsername(raw);
  if (normalized.length < 3) {
    return NextResponse.json({ available: false, reason: 'Minimum 3 characters.' });
  }
  const user = await getCurrentUser();
  const available = await isUsernameAvailable(normalized, user?.id);
  return NextResponse.json({
    available,
    normalized,
    reason: available ? null : 'Username is already taken.',
  });
}
