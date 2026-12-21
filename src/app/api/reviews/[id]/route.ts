import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { deleteUserReview, updateUserReview } from '@/lib/db/reviews';

const updateSchema = z.object({
  title: z.string().min(2).max(120),
  body: z.string().min(12).max(5000),
  rating: z.number().min(0.5).max(5).nullable().optional(),
  containsSpoilers: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid review.' },
      { status: 400 }
    );
  }

  const result = await updateUserReview({
    user,
    reviewId: id,
    title: parsed.data.title,
    body: parsed.data.body,
    rating: parsed.data.rating,
    containsSpoilers: parsed.data.containsSpoilers,
  });

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { id } = await context.params;

  const result = await deleteUserReview({ user, reviewId: id });
  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}
