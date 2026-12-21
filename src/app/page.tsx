import {
  getAllFranchises,
  getAllGames,
  getAllGenres,
  getCommunitySnapshot,
  getDevFavorites,
  getHeroFeaturedGames,
  getRecentlyReleasedGames,
  getUpcomingGames,
} from '@/lib/db/catalog';
import { getWeeklyTrending } from '@/lib/db/trending';
import { LandingPage } from '@/components/landing-page';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [
    heroGames,
    allGames,
    trendingData,
    devFavorites,
    genres,
    franchises,
    upcomingGames,
    recentGames,
    community,
  ] = await Promise.all([
    getHeroFeaturedGames(),
    getAllGames(),
    getWeeklyTrending(12),
    getDevFavorites(),
    getAllGenres(),
    getAllFranchises(),
    getUpcomingGames(10),
    getRecentlyReleasedGames(12),
    getCommunitySnapshot(),
  ]);

  const featuredGames = [...allGames]
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.popularityScore - a.popularityScore)
    .slice(0, 6);

  return (
    <LandingPage
      heroGames={heroGames}
      featuredGames={featuredGames}
      trendingData={trendingData}
      devFavorites={devFavorites}
      genres={genres}
      franchises={franchises}
      totalGamesCount={allGames.length}
      upcomingGames={upcomingGames}
      recentGames={recentGames}
      community={community}
    />
  );
}
