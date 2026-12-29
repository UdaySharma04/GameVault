import type { NormalizedGame, ReleaseStatus } from '@/lib/types';
import { slugify } from '@/lib/utils';

const cache = new Map<string, { expires: number; data: unknown }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

function getCached<T>(key: string): T | null {
  const hit = cache.get(key);
  if (!hit || hit.expires < Date.now()) {
    cache.delete(key);
    return null;
  }
  return hit.data as T;
}

function setCache(key: string, data: unknown) {
  if (cache.size > 200) {
    const first = cache.keys().next().value;
    if (first) cache.delete(first);
  }
  cache.set(key, { expires: Date.now() + CACHE_TTL_MS, data });
}

function stripHtml(input = ''): string {
  return input
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface ExternalSearchHit {
  externalId: string;
  provider: 'steam' | 'rawg';
  title: string;
  slug: string;
  coverUrl: string;
  releaseYear: number | null;
  priceDisplay?: string | null;
}

export async function searchSteamStore(query: string): Promise<ExternalSearchHit[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  const cacheKey = `steam:search:${clean.toLowerCase()}`;
  const cached = getCached<ExternalSearchHit[]>(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(clean)}&l=en&cc=us`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 600 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: Array<{ id: number; name: string; tiny_image?: string; price?: { final: number; currency: string } }>;
    };
    const results: ExternalSearchHit[] = (data.items || []).slice(0, 8).map((item) => ({
      externalId: String(item.id),
      provider: 'steam',
      title: item.name,
      slug: `steam-${item.id}-${slugify(item.name)}`,
      coverUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${item.id}/header.jpg`,
      releaseYear: null,
      priceDisplay: item.price
        ? item.price.final === 0
          ? 'Free'
          : `$${(item.price.final / 100).toFixed(2)}`
        : null,
    }));
    setCache(cacheKey, results);
    return results;
  } catch {
    return [];
  }
}

export async function fetchSteamAppNormalized(appId: number): Promise<NormalizedGame | null> {
  const cacheKey = `steam:app:${appId}`;
  const cached = getCached<NormalizedGame>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us&l=en`, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Record<string, { success: boolean; data?: Record<string, unknown> }>;
    const payload = json[String(appId)];
    if (!payload?.success || !payload.data) return null;
    const d = payload.data as {
      name: string;
      short_description?: string;
      about_the_game?: string;
      detailed_description?: string;
      header_image?: string;
      background_raw?: string;
      website?: string;
      is_free?: boolean;
      price_overview?: { final_formatted?: string };
      release_date?: { date?: string; coming_soon?: boolean };
      developers?: string[];
      publishers?: string[];
      genres?: Array<{ description: string }>;
      categories?: Array<{ description: string }>;
      platforms?: { windows?: boolean; mac?: boolean; linux?: boolean };
      screenshots?: Array<{ path_full: string; path_thumbnail: string }>;
      movies?: Array<{
        name: string;
        thumbnail: string;
        mp4?: { max?: string; '480'?: string };
        webm?: { max?: string; '480'?: string };
        hls_h264?: string;
        dash_h264?: string;
      }>;
      metacritic?: { score: number; url: string };
      recommendations?: { total: number };
      ratings?: { esrb?: { rating?: string; descriptors?: string } };
      required_age?: number;
    };

    const base = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}`;
    const cover2x = `${base}/library_600x900_2x.jpg`;
    const hero = `${base}/library_hero.jpg`;
    const logo = `${base}/logo.png`;

    const checkImage = async (u: string) => {
      try {
        const r = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(3500) });
        return r.ok && (r.headers.get('content-type') || '').startsWith('image/');
      } catch {
        return false;
      }
    };

    const [hasCover, hasHero, hasLogo] = await Promise.all([
      checkImage(cover2x),
      checkImage(hero),
      checkImage(logo),
    ]);

    const dateStr = d.release_date?.date || 'TBA';
    const parsedTime = Date.parse(dateStr);
    const iso = !Number.isNaN(parsedTime) ? new Date(parsedTime).toISOString().slice(0, 10) : null;
    const yearMatch = dateStr.match(/\b(19|20)\d{2}\b/);
    const year = !Number.isNaN(parsedTime)
      ? new Date(parsedTime).getUTCFullYear()
      : yearMatch
        ? Number(yearMatch[0])
        : null;
    const isFuture = !Number.isNaN(parsedTime) && parsedTime > Date.now();
    const releaseStatus: ReleaseStatus = d.release_date?.coming_soon || isFuture ? 'upcoming' : 'released';

    const categories = (d.categories || []).map((c) => c.description);
    const gameModes: string[] = [];
    if (categories.some((c) => /single-player/i.test(c))) gameModes.push('Single-player');
    if (categories.some((c) => /co-op/i.test(c))) gameModes.push('Co-op');
    if (categories.some((c) => /multi-player|pvp/i.test(c))) gameModes.push('Multiplayer');
    if (gameModes.length === 0) gameModes.push('Single-player');

    const platforms: string[] = [];
    if (d.platforms?.windows) platforms.push('PC');
    if (d.platforms?.mac) platforms.push('macOS');
    if (d.platforms?.linux) platforms.push('Linux');

    const recs = d.recommendations?.total || 0;
    const derivedCommunity = d.metacritic?.score
      ? Math.min(4.95, Math.max(2.5, Number((d.metacritic.score / 20 - 0.1).toFixed(2))))
      : 4.1;

    const normalized: NormalizedGame = {
      id: `steam-${appId}`,
      slug: `steam-${appId}-${slugify(d.name)}`,
      title: d.name,
      alternativeTitles: [],
      shortDescription: stripHtml(d.short_description || ''),
      description: stripHtml(d.about_the_game || d.detailed_description || d.short_description || ''),
      releaseDate: iso,
      releaseYear: year,
      releaseDateDisplay: dateStr,
      releaseStatus,
      developers: d.developers || [],
      publishers: d.publishers || [],
      genres: (d.genres || []).map((g) => g.description),
      themes: [],
      platforms: platforms.length ? platforms : ['PC'],
      gameModes,
      isMultiplayer: categories.some((c) => /multi-player|co-op|pvp/i.test(c)),
      perspective: 'third_person',
      ageRating: d.ratings?.esrb?.rating ? `ESRB ${d.ratings.esrb.rating.toUpperCase()}` : null,
      ageRatingDescription: d.ratings?.esrb?.descriptors || null,
      officialWebsite: d.website || `https://store.steampowered.com/app/${appId}/`,
      steamAppId: appId,
      rawgId: null,
      criticScore: d.metacritic?.score ?? null,
      criticSource: d.metacritic?.score ? 'Metacritic' : null,
      criticUrl: d.metacritic?.url || null,
      communityRating: derivedCommunity,
      communityRatingCount: Math.max(0, Math.round(recs * 0.08)),
      popularityScore: Math.round(recs / 100),
      recommendations: recs,
      estimatedHoursMain: null,
      estimatedHoursCompletionist: null,
      franchiseSlug: null,
      franchiseName: null,
      isFeatured: false,
      isTrending: false,
      artwork: {
        cover: hasCover ? cover2x : d.header_image || `${base}/header.jpg`,
        hero: hasHero ? hero : d.background_raw || d.screenshots?.[0]?.path_full || d.header_image || `${base}/header.jpg`,
        header: d.header_image || `${base}/header.jpg`,
        logo: hasLogo ? logo : null,
        hasPortraitCover: hasCover,
      },
      screenshots: (d.screenshots || []).slice(0, 10).map((s, idx) => ({
        url: s.path_full,
        thumbnailUrl: s.path_thumbnail,
        sortOrder: idx,
      })),
      videos: (d.movies || [])
        .map((m, idx) => ({
          title: m.name,
          thumbnailUrl: m.thumbnail || null,
          videoUrl: m.mp4?.max || m.mp4?.['480'] || m.webm?.max || m.webm?.['480'] || null,
          hlsUrl: m.hls_h264 || null,
          sortOrder: idx,
        }))
        .filter((v) => Boolean(v.videoUrl || v.hlsUrl))
        .slice(0, 4),
      purchaseLinks: [
        {
          storeName: 'Steam',
          url: `https://store.steampowered.com/app/${appId}/`,
          priceDisplay: d.is_free ? 'Free to Play' : d.price_overview?.final_formatted || null,
        },
      ],
      relationships: [],
      dataSource: 'steam',
      lastSyncedAt: new Date().toISOString(),
    };

    setCache(cacheKey, normalized);
    return normalized;
  } catch {
    return null;
  }
}
