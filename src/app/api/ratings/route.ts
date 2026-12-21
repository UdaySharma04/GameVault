import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore } from '@/lib/db/store';

const ratingSchema = z.object({
  gameSlug: z.string().min(1),
  score: z.number().min(0.5).max(5),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to rate games.' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = ratingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Rating must be between 0.5 and 5.0.' }, { status: 400 });
    }
    const rounded = Math.round(parsed.data.score * 2) / 2;
    const entry = await mutateStore((store) => {
      const now = new Date().toISOString();
      const existing = store.ratings.find(
        (r) => r.userId === user.id && r.gameSlug === parsed.data.gameSlug
      );
      if (existing) {
        existing.score = rounded;
        existing.updatedAt = now;
        return existing;
      }
      const created = {
        id: `rat-${crypto.randomUUID()}`,
        userId: user.id,
        gameSlug: parsed.data.gameSlug,
        score: rounded,
        createdAt: now,
        updatedAt: now,
      };
      store.ratings.push(created);
      return created;
    });
    return NextResponse.json({ rating: entry });
  } catch {
    return NextResponse.json({ error: 'Could not save rating.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const gameSlug = searchParams.get('gameSlug');
  if (!gameSlug) return NextResponse.json({ error: 'Missing gameSlug.' }, { status: 400 });
  await mutateStore((store) => {
    store.ratings = store.ratings.filter(
      (r) => !(r.userId === user.id && r.gameSlug === gameSlug)
    );
  });
  return NextResponse.json({ ok: true });
}
