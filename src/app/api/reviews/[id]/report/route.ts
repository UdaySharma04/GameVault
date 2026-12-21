import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore } from '@/lib/db/store';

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
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid report.' }, { status: 400 });
  }

  const report = await mutateStore((store) => {
    const existing = store.reviewReports.find(
      (r) => r.reviewId === id && r.reporterUserId === user.id
    );
    if (existing) return existing;
    const created = {
      id: `rep-${crypto.randomUUID()}`,
      reviewId: id,
      reporterUserId: user.id,
      reason: parsed.data.reason.trim(),
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    store.reviewReports.unshift(created);
    return created;
  });

  return NextResponse.json({ report }, { status: 201 });
}
