import rawCatalog from '@/data/steam-catalog.json';
import rawConsoleCatalog from '@/data/console-catalog.json';
import { DEV_FAV_LIST } from '@/data/dev-favorites';
import type { DevFavCardData } from '@/components/dev-fav-carousel';
import {
  FRANCHISE_CATALOG,
  GAME_RELATIONSHIPS_BY_APP_ID,
} from '@/lib/db/franchises';
import { readStore } from '@/lib/db/store';
import type {
  CollectionEntry,
  DiscoverQuery,
  Franchise,
  GameRelationship,
  NormalizedGame,
  ReviewEntry,
  TaxonomyItem,
} from '@/lib/types';
import { slugify } from '@/lib/utils';

type RawSteamEntry = {
  slug: string;
  title: string;
  alternativeTitles: string[];
  shortDescription: string;
  description: string;
  releaseDate: string | null;
  releaseYear: number | null;
  releaseDateDisplay: string;
  releaseStatus: NormalizedGame['releaseStatus'];
  developers: string[];
  publishers: string[];
  genres: string[];
  themes: string[];
  platforms: string[];
  gameModes: string[];
  isMultiplayer: boolean;
  perspective: NormalizedGame['perspective'];
  ageRating: string | null;
  ageRatingDescription: string | null;
  officialWebsite: string | null;
  steamAppId: number | null;
  rawgId?: number | null;
  criticScore: number | null;
  criticSource: string | null;
  criticUrl: string | null;
  recommendations: number;
  estimatedHoursMain: number | null;
  estimatedHoursCompletionist: number | null;
  franchiseSlug: string | null;
  isFeatured: boolean;
  isTrending: boolean;
  artwork: NormalizedGame['artwork'];
  screenshots: NormalizedGame['screenshots'];
  videos: NormalizedGame['videos'];
  purchaseLinks: NormalizedGame['purchaseLinks'];
  dataSource: NormalizedGame['dataSource'];
  lastSyncedAt: string;
};

const GENRE_DESCRIPTIONS: Record<string, string> = {
  Action: 'Kinetic combat, sharp reflexes, and high-stakes spectacle.',
  Adventure: 'Story-driven journeys defined by discovery, atmosphere, and mystery.',
  RPG: 'Character progression, build mastery, and world-shaping choices.',
  Indie: 'Distinctive artistic voices crafted by independent studios.',
  Strategy: 'Tactical foresight, resource synergy, and deliberate decision-making.',
  Simulation: 'Deep systemic sandboxes modeling worlds, craft, and daily life.',
  Casual: 'Approachable, endlessly replayable experiences designed for flow.',
  'Massively Multiplayer': 'Shared persistent worlds filled with live player communities.',
  Racing: 'Precision speed, vehicle mastery, and razor-edge track craft.',
  Sports: 'Competitive athletic discipline and season-long rivalries.',
};

const GENRE_ACCENTS: Record<string, string> = {
  Action: '#C96A6A',
  Adventure: '#5BA4CF',
  RPG: '#D4A853',
  Indie: '#6AB08A',
  Strategy: '#8E82C4',
  Simulation: '#6AA89F',
  Racing: '#E07A5F',
  Horror: '#A64D57',
};

const PLATFORM_DESCRIPTIONS: Record<string, string> = {
  PC: 'Full desktop library with uncapped framerates, ultrawide support, and deep modding.',
  macOS: 'Native Apple Silicon and macOS releases with seamless portability.',
  Linux: 'Verified native Linux and SteamOS handheld compatibility.',
  'PlayStation 5': 'Current-generation Sony flagship exclusives, remakes, and multiplatform blockbusters.',
  'PlayStation 4': 'Critically acclaimed PlayStation 4 era masterpieces and definitive editions.',
  'PlayStation 3': 'Seventh-generation PlayStation classics and cinematic action icons.',
  'PlayStation 2': 'Iconic sixth-generation PlayStation RPGs, horror, and action legends.',
  'PlayStation 1': 'Foundational 32-bit era classics that shaped modern gaming.',
  'Xbox Series X|S': 'Current-generation Xbox releases with high-framerate performance.',
  'Xbox One': 'Eighth-generation Xbox library and backward-compatible classics.',
  'Xbox 360': 'Landmark Xbox 360 shooters, RPGs, and cooperative icons.',
  Xbox: 'Original Xbox classics including the birth of Halo.',
  'Nintendo Switch': 'First-party Nintendo adventures and portable indie favorites.',
  'Nintendo 64': 'Revolutionary 3D console classics from the 64-bit era.',
  GameCube: 'Beloved sixth-generation Nintendo masterpieces.',
  SNES: 'Timeless 16-bit pixel-art legends and golden-age RPGs.',
};

function computeBaselineRating(entry: RawSteamEntry): { score: number; count: number } {
  const baseFromCritic = entry.criticScore
    ? Math.min(4.92, Math.max(3.1, (entry.criticScore - 10) / 18.2))
    : entry.recommendations > 50000
      ? 4.45
      : entry.recommendations > 10000
        ? 4.25
        : 4.1;
  const count = Math.max(120, Math.round(entry.recommendations * 0.04));
  return { score: Number(baseFromCritic.toFixed(2)), count };
}

const SLUG_RELATIONSHIPS: Array<{
  sourceSlug: string;
  targetSlug: string;
  relationship: GameRelationship['relationship'];
}> = [
  { sourceSlug: 'grand-theft-auto-v-legacy', targetSlug: 'grand-theft-auto-vi', relationship: 'sequel' },
  { sourceSlug: 'grand-theft-auto-vi', targetSlug: 'grand-theft-auto-v-legacy', relationship: 'prequel' },
  { sourceSlug: 'the-legend-of-zelda-ocarina-of-time', targetSlug: 'the-legend-of-zelda-breath-of-the-wild', relationship: 'sequel' },
  { sourceSlug: 'the-legend-of-zelda-breath-of-the-wild', targetSlug: 'the-legend-of-zelda-tears-of-the-kingdom', relationship: 'sequel' },
  { sourceSlug: 'the-legend-of-zelda-tears-of-the-kingdom', targetSlug: 'the-legend-of-zelda-breath-of-the-wild', relationship: 'prequel' },
  { sourceSlug: 'super-mario-64', targetSlug: 'super-mario-odyssey', relationship: 'sequel' },
  { sourceSlug: 'super-mario-odyssey', targetSlug: 'super-mario-64', relationship: 'prequel' },
  { sourceSlug: 'god-of-war-iii', targetSlug: 'god-of-war', relationship: 'sequel' },
  { sourceSlug: 'god-of-war', targetSlug: 'god-of-war-iii', relationship: 'prequel' },
  { sourceSlug: 'halo-combat-evolved', targetSlug: 'halo-3', relationship: 'sequel' },
  { sourceSlug: 'halo-3', targetSlug: 'halo-combat-evolved', relationship: 'prequel' },
  { sourceSlug: 'uncharted-4-a-thiefs-end', targetSlug: 'uncharted-legacy-of-thieves-collection', relationship: 'remaster' },
];

function buildBaseGames(): NormalizedGame[] {
  const combinedRaw = [
    ...(rawCatalog as RawSteamEntry[]),
    ...(rawConsoleCatalog as RawSteamEntry[]),
  ];

  // Strict duplicate detection by slug and Steam App ID
  const seenSlugs = new Set<string>();
  const seenAppIds = new Set<number>();
  const entries: RawSteamEntry[] = [];
  for (const e of combinedRaw) {
    if (seenSlugs.has(e.slug)) continue;
    if (e.steamAppId && seenAppIds.has(e.steamAppId)) continue;
    seenSlugs.add(e.slug);
    if (e.steamAppId) seenAppIds.add(e.steamAppId);
    entries.push(e);
  }

  const byAppId = new Map<number, RawSteamEntry>();
  const bySlug = new Map<string, RawSteamEntry>();
  for (const e of entries) {
    if (e.steamAppId) byAppId.set(e.steamAppId, e);
    bySlug.set(e.slug, e);
  }

  return entries.map((e) => {
    const baseline = computeBaselineRating(e);
    const franchiseMeta = e.franchiseSlug ? FRANCHISE_CATALOG[e.franchiseSlug] : null;
    const appRels: GameRelationship[] = e.steamAppId
      ? GAME_RELATIONSHIPS_BY_APP_ID.filter((r) => r.sourceAppId === e.steamAppId)
          .map((r) => {
            const target = byAppId.get(r.targetAppId);
            if (!target) return null;
            return {
              targetSlug: target.slug,
              targetTitle: target.title,
              targetCover: target.artwork.cover,
              targetYear: target.releaseYear,
              relationship: r.relationship,
            };
          })
          .filter((x): x is GameRelationship => x !== null)
      : [];

    const slugRels: GameRelationship[] = SLUG_RELATIONSHIPS.filter((r) => r.sourceSlug === e.slug)
      .map((r) => {
        const target = bySlug.get(r.targetSlug);
        if (!target) return null;
        return {
          targetSlug: target.slug,
          targetTitle: target.title,
          targetCover: target.artwork.cover,
          targetYear: target.releaseYear,
          relationship: r.relationship,
        };
      })
      .filter((x): x is GameRelationship => x !== null);

    const relationships = [...appRels, ...slugRels].filter(
      (rel, idx, arr) => arr.findIndex((r) => r.targetSlug === rel.targetSlug) === idx
    );

    // Popularity blends recommendations, critic acclaim, and recency
    const recencyBonus = e.releaseYear ? Math.max(0, (e.releaseYear - 2015) * 4000) : 0;
    const criticBonus = e.criticScore ? e.criticScore * 200 : 12000;
    const popularityScore = Math.round(e.recommendations * 0.4 + recencyBonus + criticBonus);

    return {
      id: e.steamAppId ? `steam-${e.steamAppId}` : `gv-${e.slug}`,
      slug: e.slug,
      title: e.title,
      alternativeTitles: e.alternativeTitles,
      shortDescription: e.shortDescription,
      description: e.description,
      releaseDate: e.releaseDate,
      releaseYear: e.releaseYear,
      releaseDateDisplay: e.releaseDateDisplay,
      releaseStatus: e.releaseStatus,
      developers: e.developers,
      publishers: e.publishers,
      genres: e.genres,
      themes: e.themes,
      platforms: e.platforms,
      gameModes: e.gameModes,
      isMultiplayer: e.isMultiplayer,
      perspective: e.perspective,
      ageRating: e.ageRating,
      ageRatingDescription: e.ageRatingDescription,
      officialWebsite: e.officialWebsite,
      steamAppId: e.steamAppId,
      rawgId: e.rawgId ?? null,
      criticScore: e.criticScore,
      criticSource: e.criticSource,
      criticUrl: e.criticUrl,
      communityRating: baseline.score,
      communityRatingCount: baseline.count,
      popularityScore,
      recommendations: e.recommendations,
      estimatedHoursMain: e.estimatedHoursMain,
      estimatedHoursCompletionist: e.estimatedHoursCompletionist,
      franchiseSlug: e.franchiseSlug,
      franchiseName: franchiseMeta?.name ?? null,
      isFeatured: e.isFeatured,
      isTrending: e.isTrending,
      artwork: e.artwork,
      screenshots: e.screenshots,
      videos: e.videos,
      purchaseLinks: e.purchaseLinks,
      relationships,
      dataSource: e.dataSource || 'steam',
      lastSyncedAt: e.lastSyncedAt,
    };
  });
}

const BASE_GAMES = buildBaseGames();

export async function getAllGames(): Promise<NormalizedGame[]> {
  try {
    const store = await readStore();
    if (!store.ratings.length) return BASE_GAMES;
    const ratingsBySlug = new Map<string, number[]>();
    for (const r of store.ratings) {
      const list = ratingsBySlug.get(r.gameSlug) || [];
      list.push(r.score);
      ratingsBySlug.set(r.gameSlug, list);
    }
    return BASE_GAMES.map((g) => {
      const userScores = ratingsBySlug.get(g.slug);
      const isFeatured =
        g.slug in store.featuredOverrides ? store.featuredOverrides[g.slug] : g.isFeatured;
      if (!userScores?.length) return isFeatured === g.isFeatured ? g : { ...g, isFeatured };
      // Blend live local user ratings gently into community score so user actions reflect immediately
      const weightedSum = g.communityRating * Math.min(g.communityRatingCount, 20) + userScores.reduce((a, b) => a + b, 0) * 2;
      const weightedCount = Math.min(g.communityRatingCount, 20) + userScores.length * 2;
      return {
        ...g,
        isFeatured,
        communityRating: Number((weightedSum / weightedCount).toFixed(2)),
        communityRatingCount: g.communityRatingCount + userScores.length,
      };
    });
  } catch {
    return BASE_GAMES;
  }
}

export async function getGameBySlug(slug: string): Promise<NormalizedGame | null> {
  const games = await getAllGames();
  return games.find((g) => g.slug === slug) ?? null;
}

export async function getHeroFeaturedGames(): Promise<NormalizedGame[]> {
  const games = await getAllGames();
  const overridden = games.filter((g) => g.isFeatured && g.artwork.hero);
  if (overridden.length >= 4) return overridden.slice(0, 6);
  const preferredOrder = [
    'elden-ring',
    'resident-evil-requiem',
    'baldurs-gate-3',
    'hades-ii',
    'cyberpunk-2077',
    'red-dead-redemption-2',
  ];
  const picks: NormalizedGame[] = [];
  for (const slug of preferredOrder) {
    const found = games.find((g) => g.slug === slug);
    if (found && found.artwork.hero) picks.push(found);
  }
  return picks.length ? picks : games.slice(0, 5);
}

export async function getDevFavorites(): Promise<DevFavCardData[]> {
  const games = await getAllGames();
  const bySlug = new Map(games.map((g) => [g.slug, g]));
  const byAppId = new Map(games.filter((g) => g.steamAppId).map((g) => [g.steamAppId!, g]));

  const out: DevFavCardData[] = [];
  for (const fav of DEV_FAV_LIST) {
    let matched: NormalizedGame | undefined;
    for (const candidate of fav.slugCandidates) {
      if (bySlug.has(candidate)) {
        matched = bySlug.get(candidate);
        break;
      }
    }
    if (!matched && fav.steamAppId) {
      matched = byAppId.get(fav.steamAppId);
    }
    if (matched) {
      out.push({
        order: fav.order,
        label: fav.label,
        shortNote: fav.shortNote,
        game: matched,
      });
    }
  }
  return out;
}

export async function getTrendingGames(limit = 14): Promise<NormalizedGame[]> {
  const games = await getAllGames();
  return games
    .filter((g) => g.isTrending)
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, limit);
}

export async function getRecentlyReleasedGames(limit = 12): Promise<NormalizedGame[]> {
  const games = await getAllGames();
  return games
    .filter((g) => g.releaseStatus === 'released' && g.releaseDate)
    .sort((a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || ''))
    .slice(0, limit);
}

export async function getUpcomingGames(limit = 12): Promise<NormalizedGame[]> {
  const games = await getAllGames();
  const upcoming = games.filter((g) => g.releaseStatus === 'upcoming');
  if (upcoming.length >= 6) return upcoming.slice(0, limit);
  // Also include the newest 2026 acclaimed releases marked clearly as "Latest & Upcoming" if fewer upcoming on Steam
  const latest2026 = games
    .filter((g) => g.releaseStatus !== 'upcoming' && (g.releaseYear ?? 0) >= 2026)
    .sort((a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || ''));
  return [...upcoming, ...latest2026].slice(0, limit);
}

export async function getRelatedGames(game: NormalizedGame, limit = 10): Promise<NormalizedGame[]> {
  const games = await getAllGames();
  const explicitSlugs = new Set(game.relationships.map((r) => r.targetSlug));
  return games
    .filter((g) => g.slug !== game.slug && !explicitSlugs.has(g.slug))
    .map((candidate) => {
      let score = 0;
      if (game.franchiseSlug && candidate.franchiseSlug === game.franchiseSlug) score += 20;
      for (const genre of candidate.genres) {
        if (game.genres.includes(genre)) score += 4;
      }
      for (const theme of candidate.themes) {
        if (game.themes.includes(theme)) score += 5;
      }
      for (const dev of candidate.developers) {
        if (game.developers.includes(dev)) score += 8;
      }
      if (candidate.perspective === game.perspective) score += 2;
      return { candidate, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.candidate.popularityScore - a.candidate.popularityScore)
    .slice(0, limit)
    .map((x) => x.candidate);
}

export async function queryGames(query: DiscoverQuery): Promise<{
  items: NormalizedGame[];
  total: number;
  page: number;
  totalPages: number;
  facets: {
    genres: string[];
    platforms: string[];
    years: number[];
    modes: string[];
    franchises: Array<{ slug: string; name: string }>;
  };
}> {
  const all = await getAllGames();

  // Build dynamic facets
  const genreSet = new Set<string>();
  const platformSet = new Set<string>();
  const yearSet = new Set<number>();
  const modeSet = new Set<string>();
  const franchiseMap = new Map<string, string>();
  for (const g of all) {
    g.genres.forEach((x) => genreSet.add(x));
    g.platforms.forEach((x) => platformSet.add(x));
    if (g.releaseYear) yearSet.add(g.releaseYear);
    g.gameModes.forEach((x) => modeSet.add(x));
    if (g.franchiseSlug && g.franchiseName) franchiseMap.set(g.franchiseSlug, g.franchiseName);
  }

  let list = [...all];
  const q = (query.q || '').trim().toLowerCase();
  if (q) {
    list = list.filter((g) => {
      const hay = [
        g.title,
        ...g.alternativeTitles,
        ...g.developers,
        ...g.publishers,
        ...g.genres,
        ...g.themes,
        ...g.platforms,
        g.franchiseName || '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }
  if (query.genre && query.genre !== 'all') {
    const target = query.genre.toLowerCase();
    list = list.filter((g) => g.genres.some((x) => slugify(x) === target || x.toLowerCase() === target));
  }
  if (query.platform && query.platform !== 'all') {
    const target = query.platform.toLowerCase();
    list = list.filter((g) => g.platforms.some((x) => slugify(x) === target || x.toLowerCase() === target));
  }
  if (query.franchise && query.franchise !== 'all') {
    list = list.filter((g) => g.franchiseSlug === query.franchise);
  }
  if (query.developer) {
    const target = query.developer.toLowerCase();
    list = list.filter((g) => g.developers.some((d) => d.toLowerCase().includes(target)));
  }
  if (query.publisher) {
    const target = query.publisher.toLowerCase();
    list = list.filter((g) => g.publishers.some((p) => p.toLowerCase().includes(target)));
  }
  if (query.year && query.year !== 'all') {
    if (query.year === 'classic') {
      list = list.filter((g) => (g.releaseYear ?? 9999) < 2018);
    } else {
      const y = Number(query.year);
      if (!Number.isNaN(y)) list = list.filter((g) => g.releaseYear === y);
    }
  }
  if (query.status && query.status !== 'all') {
    list = list.filter((g) => g.releaseStatus === query.status);
  }
  if (query.mode && query.mode !== 'all') {
    const target = query.mode.toLowerCase();
    list = list.filter((g) => g.gameModes.some((m) => m.toLowerCase() === target));
  }
  if (query.perspective && query.perspective !== 'all') {
    list = list.filter((g) => g.perspective === query.perspective);
  }
  if (query.multiplayer === 'yes') {
    list = list.filter((g) => g.isMultiplayer);
  } else if (query.multiplayer === 'no') {
    list = list.filter((g) => !g.isMultiplayer);
  }
  if (query.minRating && query.minRating > 0) {
    list = list.filter((g) => g.communityRating >= query.minRating!);
  }

  const sort = query.sort || 'popularity';
  list.sort((a, b) => {
    switch (sort) {
      case 'release_desc':
        return (b.releaseDate || '').localeCompare(a.releaseDate || '');
      case 'release_asc':
        return (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999');
      case 'rating':
        return b.communityRating - a.communityRating || b.communityRatingCount - a.communityRatingCount;
      case 'critic':
        return (b.criticScore ?? -1) - (a.criticScore ?? -1) || b.communityRating - a.communityRating;
      case 'title_asc':
        return a.title.localeCompare(b.title);
      default:
        return b.popularityScore - a.popularityScore;
    }
  });

  const limit = Math.min(48, Math.max(6, query.limit || 24));
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(totalPages, Math.max(1, query.page || 1));
  const start = (page - 1) * limit;

  return {
    items: list.slice(start, start + limit),
    total,
    page,
    totalPages,
    facets: {
      genres: [...genreSet].sort(),
      platforms: [...platformSet].sort(),
      years: [...yearSet].sort((a, b) => b - a),
      modes: [...modeSet].sort(),
      franchises: [...franchiseMap.entries()]
        .map(([slug, name]) => ({ slug, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    },
  };
}

export async function getAllGenres(): Promise<TaxonomyItem[]> {
  const games = await getAllGames();
  const buckets = new Map<string, NormalizedGame[]>();
  for (const g of games) {
    for (const genre of g.genres) {
      const list = buckets.get(genre) || [];
      list.push(g);
      buckets.set(genre, list);
    }
  }
  return [...buckets.entries()]
    .map(([name, list]) => {
      const sorted = [...list].sort((a, b) => b.popularityScore - a.popularityScore);
      const lead = sorted.find((g) => g.artwork.hasPortraitCover) || sorted[0];
      return {
        slug: slugify(name),
        name,
        description: GENRE_DESCRIPTIONS[name] || `Curated ${name.toLowerCase()} titles in the GameVault archive.`,
        count: list.length,
        coverImageUrl: lead.artwork.cover,
        heroImageUrl: lead.artwork.hero,
        accentColor: GENRE_ACCENTS[name] || '#D4A853',
      };
    })
    .sort((a, b) => b.count - a.count);
}

export async function getAllPlatforms(): Promise<TaxonomyItem[]> {
  const games = await getAllGames();
  const buckets = new Map<string, NormalizedGame[]>();
  for (const g of games) {
    for (const p of g.platforms) {
      const list = buckets.get(p) || [];
      list.push(g);
      buckets.set(p, list);
    }
  }
  return [...buckets.entries()]
    .map(([name, list]) => {
      const sorted = [...list].sort((a, b) => b.popularityScore - a.popularityScore);
      const lead = sorted[0];
      return {
        slug: slugify(name),
        name,
        description: PLATFORM_DESCRIPTIONS[name] || `Verified ${name} games indexed from official store data.`,
        count: list.length,
        coverImageUrl: lead.artwork.cover,
        heroImageUrl: lead.artwork.hero,
      };
    })
    .sort((a, b) => b.count - a.count);
}

export async function getAllFranchises(): Promise<Franchise[]> {
  const games = await getAllGames();
  const grouped = new Map<string, NormalizedGame[]>();
  for (const g of games) {
    if (!g.franchiseSlug) continue;
    const list = grouped.get(g.franchiseSlug) || [];
    list.push(g);
    grouped.set(g.franchiseSlug, list);
  }
  return Object.values(FRANCHISE_CATALOG)
    .map((meta) => {
      const entries = (grouped.get(meta.slug) || []).sort(
        (a, b) => (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999')
      );
      if (!entries.length) return null;
      const featured =
        entries.find((g) => g.steamAppId === meta.featuredAppId) ||
        entries.find((g) => g.artwork.hasPortraitCover) ||
        entries[0];
      return {
        slug: meta.slug,
        name: meta.name,
        description: meta.description,
        foundedYear: meta.foundedYear as number | null,
        heroImageUrl: featured.artwork.hero,
        coverImageUrl: featured.artwork.cover,
        gameCount: entries.length,
        games: entries,
      } satisfies Franchise;
    })
    .filter((x): x is Franchise => x !== null)
    .sort((a, b) => b.gameCount - a.gameCount || a.name.localeCompare(b.name));
}

export async function getFranchiseBySlug(slug: string): Promise<Franchise | null> {
  const all = await getAllFranchises();
  return all.find((f) => f.slug === slug) ?? null;
}

export async function getCommunitySnapshot(currentUserId?: string): Promise<{
  reviews: ReviewEntry[];
  collections: CollectionEntry[];
}> {
  const [store, games] = await Promise.all([readStore(), getAllGames()]);
  const gameMap = new Map(games.map((g) => [g.slug, g]));

  const likedReviews = new Set(
    store.reviewLikes.filter((l) => l.userId === currentUserId).map((l) => l.reviewId)
  );
  const likedCols = new Set(
    store.collectionLikes.filter((l) => l.userId === currentUserId).map((l) => l.collectionId)
  );

  const reviews = [...store.reviews]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => {
      const g = gameMap.get(r.gameSlug);
      return {
        ...r,
        gameTitle: g?.title || r.gameTitle,
        gameCover: g?.artwork.cover || r.gameCover,
        likedByMe: likedReviews.has(r.id),
      };
    });

  const collections = store.collections
    .filter((c) => c.isPublic || c.userId === currentUserId)
    .sort((a, b) => b.likesCount - a.likesCount)
    .map((c) => ({
      ...c,
      likedByMe: likedCols.has(c.id),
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

  return { reviews, collections };
}

export async function getReviewsForGame(gameSlug: string, currentUserId?: string): Promise<ReviewEntry[]> {
  const store = await readStore();
  const liked = new Set(
    store.reviewLikes.filter((l) => l.userId === currentUserId).map((l) => l.reviewId)
  );
  return store.reviews
    .filter((r) => r.gameSlug === gameSlug)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({ ...r, likedByMe: liked.has(r.id) }));
}
