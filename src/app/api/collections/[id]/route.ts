import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore, readStore } from '@/lib/db/store';
import { getAllGames } from '@/lib/db/catalog';

const patchSchema = z.object({
  title: z.string().min(2).max(80).optional(),
  description: z.string().max(600).optional(),
  isPublic: z.boolean().optional(),
  orderedGameSlugs: z.array(z.string()).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const [store, user, games] = await Promise.all([readStore(), getCurrentUser(), getAllGames()]);
  const col = store.collections.find((c) => c.id === id || c.slug === id);
  if (!col) return NextResponse.json({ error: 'Collection not found.' }, { status: 404 });
  if (!col.isPublic && col.userId !== user?.id) {
    return NextResponse.json({ error: 'This collection is private.' }, { status: 403 });
  }
  const gameMap = new Map(games.map((g) => [g.slug, g]));
  return NextResponse.json({
    collection: {
      ...col,
      items: [...col.items]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item) => {
          const g = gameMap.get(item.gameSlug);
          return {
            ...item,
            gameTitle: g?.title || item.gameSlug,
            gameCover: g?.artwork.cover || '',
            gameYear: g?.releaseYear ?? null,
          };
        }),
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid collection update.' }, { status: 400 });
  }

  const result = await mutateStore((store) => {
    const col = store.collections.find((c) => c.id === id);
    if (!col) return { error: 'Collection not found.', status: 404 as const };
    if (col.userId !== user.id && user.role !== 'admin') {
      return { error: 'Not authorized.', status: 403 as const };
    }
    if (parsed.data.title !== undefined) col.title = parsed.data.title.trim();
    if (parsed.data.description !== undefined) col.description = parsed.data.description.trim();
    if (parsed.data.isPublic !== undefined) col.isPublic = parsed.data.isPublic;
    if (parsed.data.orderedGameSlugs) {
      const orderMap = new Map(parsed.data.orderedGameSlugs.map((slug, idx) => [slug, idx]));
      col.items = col.items
        .map((item) => ({
          ...item,
          sortOrder: orderMap.get(item.gameSlug) ?? item.sortOrder,
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    col.updatedAt = new Date().toISOString();
    return { collection: col };
  });

  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result);
}
