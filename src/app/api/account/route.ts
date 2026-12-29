import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthMode, getCurrentUser } from '@/lib/auth';
import {
  changeLocalPassword,
  deleteLocalUser,
  normalizeUsername,
  SESSION_COOKIE_NAME,
  updateLocalProfile,
} from '@/lib/db/store';
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from '@/lib/db/supabase';

const avatarUrlSchema = z
  .string()
  .max(700_000)
  .refine(
    (val) => {
      if (val === '') return true;
      if (/^\/avatars\/[a-z0-9-]+\.(svg|png|webp|jpg|jpeg)$/i.test(val)) return true;
      if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Invalid avatar URL or preset selection.' }
  )
  .nullable()
  .optional();

const profilePatchSchema = z.object({
  displayName: z.string().min(2).max(40).optional(),
  username: z.string().min(3).max(24).optional(),
  bio: z.string().max(400).optional(),
  avatarUrl: avatarUrlSchema,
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

    if (getAuthMode() === 'supabase') {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: 'Supabase client unavailable.' }, { status: 500 });
      }
      const updateFields: Record<string, unknown> = {};
      if (parsed.data.displayName !== undefined) updateFields.display_name = parsed.data.displayName.trim();
      if (parsed.data.username !== undefined) {
        const norm = normalizeUsername(parsed.data.username);
        if (norm.length < 3) {
          return NextResponse.json({ error: 'Username must be at least 3 characters.' }, { status: 400 });
        }
        updateFields.username = norm;
      }
      if (parsed.data.bio !== undefined) updateFields.bio = parsed.data.bio.slice(0, 400);
      if (parsed.data.avatarUrl !== undefined) updateFields.avatar_url = parsed.data.avatarUrl || null;
      if (parsed.data.favoriteGenre !== undefined) updateFields.favorite_genre = parsed.data.favoriteGenre || null;
      if (parsed.data.profileVisibility !== undefined) {
        updateFields.profile_visibility = parsed.data.profileVisibility;
      }

      const { data: updated, error: updateErr } = await supabase
        .from('profiles')
        .update(updateFields)
        .eq('id', user.id)
        .select('*')
        .single();

      if (updateErr) {
        const isUniqueViolation = updateErr.code === '23505';
        return NextResponse.json(
          { error: isUniqueViolation ? 'That username is already taken.' : updateErr.message },
          { status: isUniqueViolation ? 409 : 400 }
        );
      }

      return NextResponse.json({
        user: {
          ...user,
          username: updated.username,
          displayName: updated.display_name,
          avatarUrl: updated.avatar_url,
          bio: updated.bio || '',
          favoriteGenre: updated.favorite_genre,
          profileVisibility: updated.profile_visibility,
        },
      });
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

  if (getAuthMode() === 'supabase') {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json(
        { error: 'SUPABASE_SERVICE_ROLE_KEY is required to delete Supabase Auth accounts.' },
        { status: 500 }
      );
    }
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    const supabase = await createSupabaseServerClient();
    if (supabase) await supabase.auth.signOut();
  } else {
    await deleteLocalUser(user.id);
  }

  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
