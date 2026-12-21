import { NextResponse } from 'next/server';
import { queryGames } from '@/lib/db/catalog';
import type { DiscoverQuery, GamePerspective, ReleaseStatus } from '@/lib/types';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query: DiscoverQuery = {
    q: searchParams.get('q') || undefined,
    genre: searchParams.get('genre') || undefined,
    platform: searchParams.get('platform') || undefined,
    franchise: searchParams.get('franchise') || undefined,
    developer: searchParams.get('developer') || undefined,
    publisher: searchParams.get('publisher') || undefined,
    year: searchParams.get('year') || undefined,
    status: (searchParams.get('status') as ReleaseStatus | 'all') || undefined,
    mode: searchParams.get('mode') || undefined,
    perspective: (searchParams.get('perspective') as GamePerspective | 'all') || undefined,
    multiplayer: (searchParams.get('multiplayer') as 'all' | 'yes' | 'no') || undefined,
    minRating: searchParams.get('minRating') ? Number(searchParams.get('minRating')) : undefined,
    sort: (searchParams.get('sort') as DiscoverQuery['sort']) || 'popularity',
    page: searchParams.get('page') ? Number(searchParams.get('page')) : 1,
    limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : 24,
  };

  const result = await queryGames(query);
  return NextResponse.json(result);
}
