/**
 * RAWG API server-side adapter.
 * Activated automatically when RAWG_API_KEY is configured in environment variables.
 * Never call from client components.
 */
import type { ExternalSearchHit } from './steam';
import { slugify } from '@/lib/utils';

export function isRawgConfigured(): boolean {
  return Boolean(process.env.RAWG_API_KEY && process.env.RAWG_API_KEY.trim().length > 0);
}

export async function searchRawgGames(query: string): Promise<ExternalSearchHit[]> {
  if (!isRawgConfigured() || query.trim().length < 2) return [];
  const apiKey = process.env.RAWG_API_KEY!.trim();
  try {
    const url = `https://api.rawg.io/api/games?key=${encodeURIComponent(apiKey)}&search=${encodeURIComponent(query)}&page_size=6`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000), next: { revalidate: 600 } });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{ id: number; name: string; background_image?: string; released?: string }>;
    };
    return (data.results || [])
      .filter((r) => Boolean(r.background_image))
      .map((r) => ({
        externalId: String(r.id),
        provider: 'rawg',
        title: r.name,
        slug: `rawg-${r.id}-${slugify(r.name)}`,
        coverUrl: r.background_image!,
        releaseYear: r.released ? Number(r.released.slice(0, 4)) : null,
      }));
  } catch {
    return [];
  }
}
