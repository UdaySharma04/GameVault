import { Suspense } from 'react';
import { queryGames } from '@/lib/db/catalog';
import { DiscoverBrowser } from '@/components/discover-browser';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Games Index',
  description: 'Complete alphabetical and critically ranked index of all games in GameVault.',
};

export default async function GamesIndexPage() {
  const result = await queryGames({ sort: 'critic', limit: 24, page: 1 });

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#090A0C]" />}>
      <DiscoverBrowser
        initialItems={result.items}
        initialTotal={result.total}
        initialTotalPages={result.totalPages}
        facets={result.facets}
        heading="Complete Game Archive"
        subheading="Every indexed title ranked by critical acclaim, community score, and release chronology."
        defaultSort="critic"
      />
    </Suspense>
  );
}
