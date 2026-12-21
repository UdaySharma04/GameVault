import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { toggleUserReviewLike } from '@/lib/db/reviews';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to like reviews.' }, { status: 401 });
  }
  const { id } = await context.params;
  const result = await toggleUserReviewLike({ userId: user.id, reviewId: id });
  if (!result) return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
  return NextResponse.json(result);
}
