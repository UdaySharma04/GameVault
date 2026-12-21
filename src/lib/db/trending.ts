import crypto from 'node:crypto';
import { getAllGames } from '@/lib/db/catalog';
import { mutateStore, readStore } from '@/lib/db/store';
import type { NormalizedGame, SyncJobRecord, TrendingEntry, TrendingSnapshot } from '@/lib/types';

function getCurrentWeekLabel(date = new Date()): string {
  const startOfWeek = new Date(date);
  const day = startOfWeek.getUTCDay();
  const diff = (day === 0 ? -6 : 1) - day;
  startOfWeek.setUTCDate(startOfWeek.getUTCDate() + diff);
  const month = startOfWeek.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setUTCDate(endOfWeek.getUTCDate() + 6);
  const endMonth = endOfWeek.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  return `Week of ${month} ${startOfWeek.getUTCDate()}–${endMonth !== month ? `${endMonth} ` : ''}${endOfWeek.getUTCDate()}, ${endOfWeek.getUTCFullYear()}`;
}

export interface EnrichedTrendingItem extends TrendingEntry {
  game: NormalizedGame;
}

export async function computeAndSaveTrending(triggeredBy = 'auto'): Promise<TrendingSnapshot> {
  const [games, store] = await Promise.all([getAllGames(), readStore()]);
  const previousSnapshot = store.trendingSnapshots[0] || null;
  const prevRankMap = new Map<string, number>();
  if (previousSnapshot) {
    for (const e of previousSnapshot.entries) {
      prevRankMap.set(e.gameSlug, e.rank);
    }
  }

  // Gather live internal signals
  const libraryCounts = new Map<string, number>();
  for (const item of store.library) {
    libraryCounts.set(item.gameSlug, (libraryCounts.get(item.gameSlug) || 0) + 1);
  }
  const reviewCounts = new Map<string, number>();
  for (const rev of store.reviews) {
    reviewCounts.set(rev.gameSlug, (reviewCounts.get(rev.gameSlug) || 0) + 1);
  }

  const nowYear = new Date().getUTCFullYear();

  const scored = games.map((game) => {
    // Transparent weighted formula (0–100 scale):
    // 1. Release recency / upcoming momentum (max 25)
    const yearDelta = game.releaseYear ? Math.max(0, nowYear - game.releaseYear) : 2;
    const recencyMomentum =
      game.releaseStatus === 'upcoming'
        ? 22
        : Math.max(4, Number((25 - yearDelta * 2.2).toFixed(1)));

    // 2. Steam recommendations velocity proxy (max 22)
    const recommendationsScore = Number(
      Math.min(22, Math.log10(Math.max(10, game.recommendations)) * 3.8).toFixed(1)
    );

    // 3. Critic score (max 15)
    const criticScore = game.criticScore
      ? Number(((game.criticScore / 100) * 15).toFixed(1))
      : 10.5;

    // 4. Community rating (max 15)
    const communityScore = Number(((game.communityRating / 5) * 15).toFixed(1));

    // 5. Internal library additions (max 10)
    const libAdds = libraryCounts.get(game.slug) || 0;
    const libraryAdditions = Number(Math.min(10, libAdds * 3.2).toFixed(1));

    // 6. Recent review activity (max 8)
    const revCnt = reviewCounts.get(game.slug) || 0;
    const reviewActivity = Number(Math.min(8, revCnt * 2.5).toFixed(1));

    // 7. Detail-page views (max 5)
    const views = store.gameViews[game.slug] || 0;
    const detailViews = Number(Math.min(5, Math.log10(Math.max(1, views + 1)) * 1.6).toFixed(1));

    const trendScore = Number(
      (
        recencyMomentum +
        recommendationsScore +
        criticScore +
        communityScore +
        libraryAdditions +
        reviewActivity +
        detailViews
      ).toFixed(2)
    );

    return {
      gameSlug: game.slug,
      trendScore,
      signals: {
        recencyMomentum,
        recommendationsScore,
        criticScore,
        communityScore,
        libraryAdditions,
        reviewActivity,
        detailViews,
      },
    };
  });

  scored.sort((a, b) => b.trendScore - a.trendScore);
  const top20 = scored.slice(0, 20);

  const entries: TrendingEntry[] = top20.map((item, idx) => {
    const rank = idx + 1;
    const previousRank = prevRankMap.get(item.gameSlug) ?? null;
    const rankDelta = previousRank === null ? null : previousRank - rank;
    const status: TrendingEntry['status'] =
      previousRank === null
        ? 'new'
        : rankDelta! > 0
          ? 'rising'
          : rankDelta! < 0
            ? 'falling'
            : 'steady';
    return {
      gameSlug: item.gameSlug,
      rank,
      previousRank,
      rankDelta,
      status,
      trendScore: item.trendScore,
      signals: item.signals,
    };
  });

  const snapshot: TrendingSnapshot = {
    id: `trend-${crypto.randomUUID()}`,
    periodLabel: getCurrentWeekLabel(),
    generatedAt: new Date().toISOString(),
    entries,
  };

  await mutateStore((s) => {
    s.trendingSnapshots.unshift(snapshot);
    s.trendingSnapshots = s.trendingSnapshots.slice(0, 12); // retain 12 weeks of history
    s.syncJobs.unshift({
      id: `job-${crypto.randomUUID()}`,
      jobType: 'weekly_trending',
      status: 'completed',
      itemsProcessed: games.length,
      itemsAdded: 0,
      itemsUpdated: entries.length,
      errorMessage: null,
      startedAt: snapshot.generatedAt,
      finishedAt: new Date().toISOString(),
      triggeredBy,
    });
    s.syncJobs = s.syncJobs.slice(0, 50);
  });

  return snapshot;
}

let activeTrendingPromise: Promise<TrendingSnapshot> | null = null;

export async function getWeeklyTrending(limit = 12): Promise<{
  periodLabel: string;
  generatedAt: string;
  items: EnrichedTrendingItem[];
}> {
  const [store, games] = await Promise.all([readStore(), getAllGames()]);
  const gameMap = new Map(games.map((g) => [g.slug, g]));

  let snapshot = store.trendingSnapshots[0] || null;
  if (!snapshot) {
    if (!activeTrendingPromise) {
      activeTrendingPromise = computeAndSaveTrending('initial_bootstrap').finally(() => {
        activeTrendingPromise = null;
      });
    }
    snapshot = await activeTrendingPromise;
  }

  const items: EnrichedTrendingItem[] = snapshot.entries
    .map((entry) => {
      const game = gameMap.get(entry.gameSlug);
      if (!game) return null;
      return { ...entry, game };
    })
    .filter((x): x is EnrichedTrendingItem => x !== null)
    .slice(0, limit);

  return {
    periodLabel: snapshot.periodLabel,
    generatedAt: snapshot.generatedAt,
    items,
  };
}

let activeSyncPromise: Promise<SyncJobRecord> | null = null;

export async function runCatalogSyncJob(
  jobType: SyncJobRecord['jobType'] = 'daily_catalog_sync',
  triggeredBy = 'cron'
): Promise<SyncJobRecord> {
  // Prevent duplicate concurrent sync jobs
  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    const startedAt = new Date().toISOString();
    const jobId = `job-${crypto.randomUUID()}`;
    try {
      const games = await getAllGames();
      const missingArtwork = games.filter((g) => !g.artwork.cover || !g.artwork.hero).length;
      const missingDesc = games.filter((g) => !g.shortDescription).length;

      // Refresh trending snapshot as part of daily/manual sync
      await computeAndSaveTrending(triggeredBy);

      const record: SyncJobRecord = {
        id: jobId,
        jobType,
        status: 'completed',
        itemsProcessed: games.length,
        itemsAdded: 0,
        itemsUpdated: missingArtwork === 0 && missingDesc === 0 ? games.length : games.length - missingArtwork,
        errorMessage:
          missingArtwork > 0 || missingDesc > 0
            ? `Quality check flagged ${missingArtwork} missing artwork and ${missingDesc} missing descriptions.`
            : null,
        startedAt,
        finishedAt: new Date().toISOString(),
        triggeredBy,
      };
      await mutateStore((s) => {
        s.syncJobs.unshift(record);
        s.syncJobs = s.syncJobs.slice(0, 50);
      });
      return record;
    } catch (err) {
      const failed: SyncJobRecord = {
        id: jobId,
        jobType,
        status: 'failed',
        itemsProcessed: 0,
        itemsAdded: 0,
        itemsUpdated: 0,
        errorMessage: err instanceof Error ? err.message : 'Unknown sync error',
        startedAt,
        finishedAt: new Date().toISOString(),
        triggeredBy,
      };
      await mutateStore((s) => {
        s.syncJobs.unshift(failed);
        s.syncJobs = s.syncJobs.slice(0, 50);
      });
      return failed;
    } finally {
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}
