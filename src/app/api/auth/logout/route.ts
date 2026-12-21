import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { logoutLocalToken, SESSION_COOKIE_NAME } from '@/lib/db/store';

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  await logoutLocalToken(token);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
