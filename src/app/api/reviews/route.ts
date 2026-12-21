import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { getGameBySlug } from '@/lib/db/catalog';
import { mutateStore, readStore } from '@/lib/db/store';

const reviewSchema = z.object({
  gameSlug: z.string().min(1),
  title: z.string().min(2, 'Add a short headline for your review.').max(120),
  body: z.string().min(12, 'Write at least a sentence or two.').max(5000),
  rating: z.number().min(0.5).max(5).nullable().optional(),
  containsSpoilers: z.boolean().optional(),
  platformPlayed: z.string().max(40).nullable().optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const gameSlug = searchParams.get('gameSlug');
  const [store, user] = await Promise.all([readStore(), getCurrentUser()]);
  const likedIds = new Set(
    store.reviewLikes.filter((l) => l.userId === user?.id).map((l) => l.reviewId)
  );
  const reviews = store.reviews
    .filter((r) => (!gameSlug ? true : r.gameSlug === gameSlug))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({ ...r, likedByMe: likedIds.has(r.id) }));
  return NextResponse.json({ reviews });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to publish a review.' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid review.' }, { status: 400 });
    }
    const game = await getGameBySlug(parsed.data.gameSlug);
    const review = await mutateStore((store) => {
      const now = new Date().toISOString();
      const existing = store.reviews.find(
        (r) => r.userId === user.id && r.gameSlug === parsed.data.gameSlug
      );
      if (parsed.data.rating) {
        const rat = store.ratings.find(
          (r) => r.userId === user.id && r.gameSlug === parsed.data.gameSlug
        );
        const rounded = Math.round(parsed.data.rating * 2) / 2;
        if (rat) {
          rat.score = rounded;
          rat.updatedAt = now;
        } else {
          store.ratings.push({
            id: `rat-${crypto.randomUUID()}`,
            userId: user.id,
            gameSlug: parsed.data.gameSlug,
            score: rounded,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      if (existing) {
        existing.title = parsed.data.title.trim();
        existing.body = parsed.data.body.trim();
        existing.rating = parsed.data.rating ?? existing.rating;
        existing.containsSpoilers = Boolean(parsed.data.containsSpoilers);
        existing.platformPlayed = parsed.data.platformPlayed ?? existing.platformPlayed;
        existing.updatedAt = now;
        return existing;
      }

      const created = {
        id: `rev-${crypto.randomUUID()}`,
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        isCritic: user.isCritic,
        gameSlug: parsed.data.gameSlug,
        gameTitle: game?.title || parsed.data.gameSlug,
        gameCover: game?.artwork.cover || '',
        title: parsed.data.title.trim(),
        body: parsed.data.body.trim(),
        rating: parsed.data.rating ?? null,
        containsSpoilers: Boolean(parsed.data.containsSpoilers),
        platformPlayed: parsed.data.platformPlayed || 'PC',
        likesCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      store.reviews.unshift(created);
      return created;
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to publish review.' }, { status: 500 });
  }
}
