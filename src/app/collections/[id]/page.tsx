import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getAllGames } from '@/lib/db/catalog';
import { readStore } from '@/lib/db/store';
import { CollectionDetailClient } from '@/components/collection-detail-client';

export const dynamic = 'force-dynamic';

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [store, user, games] = await Promise.all([readStore(), getCurrentUser(), getAllGames()]);
  const col = store.collections.find((c) => c.id === id || c.slug === id);
  if (!col) notFound();
  if (!col.isPublic && col.userId !== user?.id) notFound();

  const gameMap = new Map(games.map((g) => [g.slug, g]));
  const enriched = {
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
  };

  return <CollectionDetailClient initialCollection={enriched} />;
}
