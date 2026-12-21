import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore, readStore } from '@/lib/db/store';
import { slugify } from '@/lib/utils';

const createCollectionSchema = z.object({
  title: z.string().min(2, 'Give your collection a title.').max(80),
  description: z.string().max(600).optional(),
  isPublic: z.boolean().optional(),
  initialGameSlug: z.string().optional(),
});

export async function GET() {
  const [store, user] = await Promise.all([readStore(), getCurrentUser()]);
  const collections = store.collections.filter((c) => c.isPublic || c.userId === user?.id);
  return NextResponse.json({ collections });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to create collections.' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = createCollectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid collection.' },
        { status: 400 }
      );
    }
    const collection = await mutateStore((store) => {
      const now = new Date().toISOString();
      const baseSlug = slugify(parsed.data.title) || 'collection';
      const exists = store.collections.some(
        (c) => c.userId === user.id && c.slug === baseSlug
      );
      const created = {
        id: `col-${crypto.randomUUID()}`,
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        slug: exists ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug,
        title: parsed.data.title.trim(),
        description: (parsed.data.description || '').trim(),
        isPublic: parsed.data.isPublic ?? true,
        likesCount: 0,
        items: parsed.data.initialGameSlug
          ? [{ gameSlug: parsed.data.initialGameSlug, note: '', sortOrder: 0 }]
          : [],
        createdAt: now,
        updatedAt: now,
      };
      store.collections.unshift(created);
      return created;
    });
    return NextResponse.json({ collection }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not create collection.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });
  await mutateStore((store) => {
    store.collections = store.collections.filter((c) => !(c.id === id && c.userId === user.id));
  });
  return NextResponse.json({ ok: true });
}
