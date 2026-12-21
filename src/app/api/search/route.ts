import { NextResponse } from 'next/server';
import { queryGames, getAllFranchises } from '@/lib/db/catalog';
import { searchSteamStore } from '@/lib/providers/steam';
import { searchRawgGames } from '@/lib/providers/rawg';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  const includeExternal = searchParams.get('external') === '1';

  if (q.length < 1) {
    const { items } = await queryGames({ sort: 'popularity', limit: 6 });
    return NextResponse.json({
      games: items.map((g) => ({
        slug: g.slug,
        title: g.title,
        cover: g.artwork.cover,
        year: g.releaseYear,
        genres: g.genres.slice(0, 2),
        criticScore: g.criticScore,
        communityRating: g.communityRating,
        developers: g.developers.slice(0, 1),
      })),
      franchises: [],
      external: [],
    });
  }

  const [{ items }, allFranchises] = await Promise.all([
    queryGames({ q, sort: 'popularity', limit: 8 }),
    getAllFranchises(),
  ]);

  const ql = q.toLowerCase();
  const matchingFranchises = allFranchises
    .filter((f) => f.name.toLowerCase().includes(ql) || f.slug.includes(ql))
    .slice(0, 3)
    .map((f) => ({
      slug: f.slug,
      name: f.name,
      gameCount: f.gameCount,
      cover: f.coverImageUrl,
    }));

  let external: Awaited<ReturnType<typeof searchSteamStore>> = [];
  if (includeExternal && q.length >= 2) {
    const knownAppIds = new Set(items.map((g) => String(g.steamAppId)));
    const [steamHits, rawgHits] = await Promise.all([
      searchSteamStore(q),
      searchRawgGames(q),
    ]);
    external = [
      ...steamHits.filter((h) => !knownAppIds.has(h.externalId)),
      ...rawgHits,
    ].slice(0, 5);
  }

  return NextResponse.json({
    games: items.map((g) => ({
      slug: g.slug,
      title: g.title,
      cover: g.artwork.cover,
      year: g.releaseYear,
      genres: g.genres.slice(0, 2),
      criticScore: g.criticScore,
      communityRating: g.communityRating,
      developers: g.developers.slice(0, 1),
    })),
    franchises: matchingFranchises,
    external,
  });
}
