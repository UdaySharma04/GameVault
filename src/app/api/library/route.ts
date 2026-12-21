import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore, readStore, upsertLibraryItem } from '@/lib/db/store';
import { getAllGames } from '@/lib/db/catalog';

const librarySchema = z.object({
  gameSlug: z.string().min(1),
  status: z.enum(['want_to_play', 'currently_playing', 'completed', 'on_hold', 'dropped']),
  personalNotes: z.string().max(2000).optional(),
  hoursPlayed: z.number().min(0).max(10000).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  const [store, games] = await Promise.all([readStore(), getAllGames()]);
  const gameMap = new Map(games.map((g) => [g.slug, g]));

  const entries = store.library
    .filter((l) => l.userId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((entry) => ({
      ...entry,
      game: gameMap.get(entry.gameSlug) || null,
      myRating:
        store.ratings.find((r) => r.userId === user.id && r.gameSlug === entry.gameSlug)?.score ??
        null,
    }))
    .filter((e) => e.game !== null);

  const ratings = store.ratings.filter((r) => r.userId === user.id);
  const collections = store.collections
    .filter((c) => c.userId === user.id)
    .map((c) => ({
      ...c,
      items: c.items.map((item) => {
        const g = gameMap.get(item.gameSlug);
        return {
          ...item,
          gameTitle: g?.title || item.gameSlug,
          gameCover: g?.artwork.cover || '',
          gameYear: g?.releaseYear ?? null,
        };
      }),
    }));

  const genreCounts = new Map<string, number>();
  let totalHours = 0;
  for (const e of entries) {
    totalHours += e.hoursPlayed || 0;
    for (const genre of e.game?.genres || []) {
      genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1);
    }
  }
  const topGenres = [...genreCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  const avgRating = ratings.length
    ? Number((ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length).toFixed(2))
    : 0;

  return NextResponse.json({
    entries,
    collections,
    stats: {
      totalGames: entries.length,
      wantToPlay: entries.filter((e) => e.status === 'want_to_play').length,
      currentlyPlaying: entries.filter((e) => e.status === 'currently_playing').length,
      completed: entries.filter((e) => e.status === 'completed').length,
      onHold: entries.filter((e) => e.status === 'on_hold').length,
      dropped: entries.filter((e) => e.status === 'dropped').length,
      totalHours: Number(totalHours.toFixed(1)),
      ratingsCount: ratings.length,
      avgRating,
      topGenres,
    },
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to organize your library.' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = librarySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid entry.' }, { status: 400 });
    }
    const entry = await upsertLibraryItem({
      userId: user.id,
      ...parsed.data,
    });
    return NextResponse.json({ entry });
  } catch {
    return NextResponse.json({ error: 'Could not save library entry.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const gameSlug = searchParams.get('gameSlug');
  if (!gameSlug) {
    return NextResponse.json({ error: 'Missing gameSlug.' }, { status: 400 });
  }
  await mutateStore((store) => {
    store.library = store.library.filter(
      (item) => !(item.userId === user.id && item.gameSlug === gameSlug)
    );
  });
  return NextResponse.json({ ok: true });
}
