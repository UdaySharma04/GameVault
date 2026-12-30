import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth';
import { getGameBySlug, getRelatedGames, getReviewsForGame } from '@/lib/db/catalog';
import { getUserRatingForGame } from '@/lib/db/reviews';
import { getVerdictSummary } from '@/lib/db/verdicts';
import { incrementGameView, readStore } from '@/lib/db/store';
import { fetchSteamAppNormalized } from '@/lib/providers/steam';
import { GameDetailClient } from '@/components/game-detail-client';

export const dynamic = 'force-dynamic';

async function resolveGame(slug: string) {
  const local = await getGameBySlug(slug);
  if (local) return local;
  // Support live on-demand lookup for external Steam search hits (/games/steam-1245620)
  const steamMatch = slug.match(/^steam-(\d+)/);
  if (steamMatch) {
    return fetchSteamAppNormalized(Number(steamMatch[1]));
  }
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = await resolveGame(slug);
  if (!game) return { title: 'Game Not Found' };
  return {
    title: game.title,
    description: game.shortDescription,
  };
}

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = await resolveGame(slug);
  if (!game) notFound();

  incrementGameView(game.slug).catch(() => {});

  const user = await getCurrentUser();
  const [related, reviews, store, initialUserRating, initialVerdictSummary] = await Promise.all([
    getRelatedGames(game, 10),
    getReviewsForGame(game.slug, user?.id),
    readStore(),
    user ? getUserRatingForGame(user.id, game.slug) : Promise.resolve(null),
    getVerdictSummary(game.slug, user?.id),
  ]);

  const initialLibraryEntry = user
    ? store.library.find((l) => l.userId === user.id && l.gameSlug === game.slug) || null
    : null;
  const initialCollections = user
    ? store.collections.filter((c) => c.userId === user.id)
    : [];

  return (
    <GameDetailClient
      game={game}
      related={related}
      initialReviews={reviews}
      initialLibraryEntry={initialLibraryEntry}
      initialUserRating={initialUserRating}
      initialVerdictSummary={initialVerdictSummary}
      initialCollections={initialCollections}
    />
  );
}
