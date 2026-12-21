import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore } from '@/lib/db/store';

const itemSchema = z.object({
  gameSlug: z.string().min(1),
  note: z.string().max(400).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  const parsed = itemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid game entry.' }, { status: 400 });
  }

  const result = await mutateStore((store) => {
    const col = store.collections.find((c) => c.id === id && c.userId === user.id);
    if (!col) return { error: 'Collection not found or unauthorized.' };
    if (col.items.some((i) => i.gameSlug === parsed.data.gameSlug)) {
      return { collection: col, duplicate: true };
    }
    col.items.push({
      gameSlug: parsed.data.gameSlug,
      note: parsed.data.note || '',
      sortOrder: col.items.length,
    });
    col.updatedAt = new Date().toISOString();
    return { collection: col, duplicate: false };
  });

  if ('error' in result) return NextResponse.json({ error: result.error }, { status: 404 });
  return NextResponse.json(result);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const gameSlug = searchParams.get('gameSlug');
  if (!gameSlug) return NextResponse.json({ error: 'Missing gameSlug.' }, { status: 400 });

  await mutateStore((store) => {
    const col = store.collections.find((c) => c.id === id && c.userId === user.id);
    if (!col) return;
    col.items = col.items.filter((i) => i.gameSlug !== gameSlug);
    col.updatedAt = new Date().toISOString();
  });
  return NextResponse.json({ ok: true });
}
