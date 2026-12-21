import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthMode, getCurrentUser } from '@/lib/auth';
import {
  changeLocalPassword,
  deleteLocalUser,
  SESSION_COOKIE_NAME,
  updateLocalProfile,
} from '@/lib/db/store';

const profilePatchSchema = z.object({
  displayName: z.string().min(2).max(40).optional(),
  username: z.string().min(3).max(24).optional(),
  bio: z.string().max(400).optional(),
  avatarUrl: z.string().url().or(z.literal('')).nullable().optional(),
  favoriteGenre: z.string().max(40).nullable().optional(),
  profileVisibility: z.enum(['public', 'private']).optional(),
});

const passwordPatchSchema = z.object({
  action: z.literal('change_password'),
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.'),
});

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  try {
    const body = await request.json();

    if (body?.action === 'change_password') {
      const parsed = passwordPatchSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || 'Invalid password payload.' },
          { status: 400 }
        );
      }
      if (getAuthMode() === 'supabase') {
        return NextResponse.json(
          { error: 'Use Supabase password update directly on the client when Supabase Auth is active.' },
          { status: 400 }
        );
      }
      const res = await changeLocalPassword(user.id, parsed.data.currentPassword, parsed.data.newPassword);
      if ('error' in res) return NextResponse.json({ error: res.error }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    const parsed = profilePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid profile update.' },
        { status: 400 }
      );
    }
    const result = await updateLocalProfile(user.id, parsed.data);
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: 409 });
    return NextResponse.json({ user: result.user });
  } catch {
    return NextResponse.json({ error: 'Unable to update account.' }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  await deleteLocalUser(user.id);
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
