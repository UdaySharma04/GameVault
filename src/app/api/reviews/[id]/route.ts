import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore } from '@/lib/db/store';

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
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid review.' }, { status: 400 });
  }

  const result = await mutateStore((store) => {
    const rev = store.reviews.find((r) => r.id === id);
    if (!rev) return { error: 'Review not found.', status: 404 as const };
    if (rev.userId !== user.id && user.role !== 'admin') {
      return { error: 'Not authorized to edit this review.', status: 403 as const };
    }
    rev.title = parsed.data.title.trim();
    rev.body = parsed.data.body.trim();
    if (parsed.data.rating !== undefined) rev.rating = parsed.data.rating;
    if (parsed.data.containsSpoilers !== undefined) {
      rev.containsSpoilers = parsed.data.containsSpoilers;
    }
    rev.updatedAt = new Date().toISOString();
    return { review: rev };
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

  const result = await mutateStore((store) => {
    const rev = store.reviews.find((r) => r.id === id);
    if (!rev) return { error: 'Review not found.', status: 404 as const };
    if (rev.userId !== user.id && user.role !== 'admin') {
      return { error: 'Not authorized to delete this review.', status: 403 as const };
    }
    store.reviews = store.reviews.filter((r) => r.id !== id);
    store.reviewLikes = store.reviewLikes.filter((l) => l.reviewId !== id);
    return { ok: true };
  });

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}
