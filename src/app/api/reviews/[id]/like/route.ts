import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore } from '@/lib/db/store';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to like reviews.' }, { status: 401 });
  }
  const { id } = await context.params;
  const result = await mutateStore((store) => {
    const review = store.reviews.find((r) => r.id === id);
    if (!review) return null;
    const idx = store.reviewLikes.findIndex((l) => l.userId === user.id && l.reviewId === id);
    let liked = false;
    if (idx >= 0) {
      store.reviewLikes.splice(idx, 1);
      review.likesCount = Math.max(0, review.likesCount - 1);
    } else {
      store.reviewLikes.push({ userId: user.id, reviewId: id });
      review.likesCount += 1;
      liked = true;
    }
    return { liked, likesCount: review.likesCount };
  });

  if (!result) return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
  return NextResponse.json(result);
}
