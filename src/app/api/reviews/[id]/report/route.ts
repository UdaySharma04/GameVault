import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { submitReviewReport } from '@/lib/db/reviews';

const reportSchema = z.object({
  reason: z.string().min(4, 'Please describe why you are reporting this review.').max(500),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to report content.' }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid report.' },
      { status: 400 }
    );
  }

  const result = await submitReviewReport({
    userId: user.id,
    reviewId: id,
    reason: parsed.data.reason,
  });

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ report: result.report }, { status: 201 });
}
