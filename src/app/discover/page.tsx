import { Suspense } from 'react';
import { queryGames } from '@/lib/db/catalog';
import { DiscoverBrowser } from '@/components/discover-browser';
import type { DiscoverQuery, GamePerspective, ReleaseStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Discover',
  description: 'Search, filter, and explore video games across every genre, platform, and franchise.',
};

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : undefined);

  const query: DiscoverQuery = {
    q: pick('q'),
    genre: pick('genre'),
    platform: pick('platform'),
    franchise: pick('franchise'),
    developer: pick('developer'),
    publisher: pick('publisher'),
    year: pick('year'),
    status: (pick('status') as ReleaseStatus | 'all') || undefined,
    mode: pick('mode'),
    perspective: (pick('perspective') as GamePerspective | 'all') || undefined,
    multiplayer: (pick('multiplayer') as 'all' | 'yes' | 'no') || undefined,
    minRating: pick('minRating') ? Number(pick('minRating')) : undefined,
    sort: (pick('sort') as DiscoverQuery['sort']) || 'popularity',
    page: pick('page') ? Number(pick('page')) : 1,
    limit: 24,
  };

  const result = await queryGames(query);

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#090A0C]" />}>
      <DiscoverBrowser
        initialItems={result.items}
        initialTotal={result.total}
        initialTotalPages={result.totalPages}
        facets={result.facets}
      />
    </Suspense>
  );
}
