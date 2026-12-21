import { NextResponse } from 'next/server';
import { z } from 'zod';
import { loginLocalUser, SESSION_COOKIE_NAME } from '@/lib/db/store';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Enter a valid email and password.' }, { status: 400 });
    }
    const result = await loginLocalUser(parsed.data.email, parsed.data.password);
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }
    const res = NextResponse.json({ user: result.user });
    res.cookies.set(SESSION_COOKIE_NAME, result.token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 3600,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Unable to sign in.' }, { status: 500 });
  }
}
