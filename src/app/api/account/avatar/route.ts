import { NextResponse } from 'next/server';
import { getAuthMode, getCurrentUser } from '@/lib/auth';
import { updateLocalProfile } from '@/lib/db/store';
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from '@/lib/db/supabase';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

function extensionForMime(mime: string): string {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  return 'png';
}

async function ensureAvatarsBucket() {
  const admin = createSupabaseAdminClient();
  if (!admin) return;
  try {
    const { data: buckets } = await admin.storage.listBuckets();
    const exists = buckets?.some((b) => b.id === 'avatars');
    if (!exists) {
      await admin.storage.createBucket('avatars', {
        public: true,
        fileSizeLimit: MAX_FILE_BYTES,
        allowedMimeTypes: Array.from(ALLOWED_MIME_TYPES),
      });
    }
  } catch {
    // Non-fatal: bucket may already exist via migration 005_avatars_storage.sql
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided.' }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported format. Please upload a JPG, PNG, or WEBP image.' },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: 'Image must be between 1 byte and 5 MB.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (getAuthMode() === 'supabase') {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: 'Supabase client unavailable.' }, { status: 500 });
      }

      await ensureAvatarsBucket();

      const ext = extensionForMime(file.type);
      const fileName = `avatar-${Date.now()}.${ext}`;
      const objectPath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(objectPath, buffer, {
          contentType: file.type,
          cacheControl: '3600',
          upsert: true,
        });

      if (uploadError) {
        return NextResponse.json(
          {
            error:
              uploadError.message.includes('Bucket not found')
                ? 'Avatars storage bucket is not configured yet. Run supabase/migrations/005_avatars_storage.sql in Supabase.'
                : uploadError.message,
          },
          { status: 400 }
        );
      }

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(objectPath);
      const publicUrl = publicUrlData.publicUrl;

      const { data: updated, error: profileError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id)
        .select('*')
        .single();

      if (profileError) {
        return NextResponse.json({ error: profileError.message }, { status: 400 });
      }

      // Clean up older avatar files in this user's folder (best-effort)
      try {
        const { data: existingFiles } = await supabase.storage
          .from('avatars')
          .list(user.id, { limit: 50 });
        const stalePaths = (existingFiles || [])
          .filter((item) => item.name && item.name !== fileName)
          .map((item) => `${user.id}/${item.name}`);
        if (stalePaths.length > 0) {
          await supabase.storage.from('avatars').remove(stalePaths);
        }
      } catch {
        // Ignore cleanup failures
      }

      return NextResponse.json({
        avatarUrl: publicUrl,
        user: {
          ...user,
          avatarUrl: updated.avatar_url,
        },
      });
    }

    // Local Dev / Memory fallback (no filesystem writes for Vercel EROFS safety)
    if (buffer.byteLength > 512 * 1024) {
      return NextResponse.json(
        { error: 'In local memory mode, cropped avatar must be under 512 KB.' },
        { status: 400 }
      );
    }

    const dataUrl = `data:${file.type};base64,${buffer.toString('base64')}`;
    const result = await updateLocalProfile(user.id, { avatarUrl: dataUrl });
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      avatarUrl: dataUrl,
      user: result.user,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to upload avatar.' }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    if (getAuthMode() === 'supabase') {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: 'Supabase client unavailable.' }, { status: 500 });
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', user.id);

      if (profileError) {
        return NextResponse.json({ error: profileError.message }, { status: 400 });
      }

      try {
        const { data: existingFiles } = await supabase.storage
          .from('avatars')
          .list(user.id, { limit: 50 });
        const paths = (existingFiles || [])
          .filter((item) => item.name)
          .map((item) => `${user.id}/${item.name}`);
        if (paths.length > 0) {
          await supabase.storage.from('avatars').remove(paths);
        }
      } catch {
        // Best-effort storage cleanup
      }

      return NextResponse.json({
        avatarUrl: null,
        user: {
          ...user,
          avatarUrl: null,
        },
      });
    }

    const result = await updateLocalProfile(user.id, { avatarUrl: null });
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      avatarUrl: null,
      user: result.user,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to remove avatar.' }, { status: 500 });
  }
}
