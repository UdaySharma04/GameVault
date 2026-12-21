import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { getGameBySlug } from '@/lib/db/catalog';
import { listPublicReviews, upsertUserReview } from '@/lib/db/reviews';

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
  const user = await getCurrentUser();
  const reviews = await listPublicReviews({
    gameSlug,
    viewerUserId: user?.id ?? null,
  });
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
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid review.' },
        { status: 400 }
      );
    }
    const game = await getGameBySlug(parsed.data.gameSlug);
    const result = await upsertUserReview({
      user,
      gameSlug: parsed.data.gameSlug,
      gameTitle: game?.title || parsed.data.gameSlug,
      gameCover: game?.artwork.cover || '',
      title: parsed.data.title,
      body: parsed.data.body,
      rating: parsed.data.rating,
      containsSpoilers: parsed.data.containsSpoilers,
      platformPlayed: parsed.data.platformPlayed,
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ review: result.review }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to publish review.' }, { status: 500 });
  }
}
