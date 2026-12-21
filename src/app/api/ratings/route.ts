import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { deleteUserRating, upsertUserRating } from '@/lib/db/reviews';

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
    const entry = await upsertUserRating({
      userId: user.id,
      gameSlug: parsed.data.gameSlug,
      score: parsed.data.score,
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
  await deleteUserRating({ userId: user.id, gameSlug });
  return NextResponse.json({ ok: true });
}
