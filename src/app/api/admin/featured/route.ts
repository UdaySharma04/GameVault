import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore } from '@/lib/db/store';

const schema = z.object({
  gameSlug: z.string().min(1),
  isFeatured: z.boolean(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }
  await mutateStore((store) => {
    store.featuredOverrides[parsed.data.gameSlug] = parsed.data.isFeatured;
  });
  return NextResponse.json({ ok: true, ...parsed.data });
}
