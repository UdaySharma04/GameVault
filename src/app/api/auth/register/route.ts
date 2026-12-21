import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createLocalUser, SESSION_COOKIE_NAME } from '@/lib/db/store';
import { getAuthMode } from '@/lib/auth';

const registerSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  username: z.string().min(3, 'Username must be at least 3 characters.').max(24),
  displayName: z.string().min(2, 'Display name must be at least 2 characters.').max(40),
  termsAccepted: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration data.' },
        { status: 400 }
      );
    }

    if (getAuthMode() === 'supabase') {
      return NextResponse.json(
        { error: 'Use Supabase Auth client flow when Supabase credentials are active.' },
        { status: 400 }
      );
    }

    const result = await createLocalUser(parsed.data);
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    const res = NextResponse.json({ user: result.user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, result.token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 3600,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Unable to process registration.' }, { status: 500 });
  }
}
