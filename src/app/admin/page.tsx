import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getAllGames } from '@/lib/db/catalog';
import { readStore } from '@/lib/db/store';
import { getWeeklyTrending } from '@/lib/db/trending';
import { AdminDashboardClient } from '@/components/admin-dashboard-client';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin Console' };

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md flex-col items-center justify-center px-4 pt-24 text-center">
        <ShieldAlert className="h-10 w-10 text-[#C96A6A]" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-[#F2F3F5]">
          Administrator access required
        </h1>
        <p className="mt-2 text-sm text-[#8C93A1]">
          Sign in with an authorized GameVault admin account to access sync controls and data quality monitoring.
        </p>
        <Link
          href="/login?next=/admin"
          className="mt-5 rounded-xl bg-[#D4A853] px-6 py-2.5 text-sm font-semibold text-[#090A0C]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const [store, games, trending] = await Promise.all([
    readStore(),
    getAllGames(),
    getWeeklyTrending(10),
  ]);

  const dataQualityIssues = {
    missingArtwork: games.filter((g) => !g.artwork.cover || !g.artwork.hero).length,
    missingDescriptions: games.filter((g) => !g.shortDescription).length,
    missingCriticScore: games.filter((g) => g.criticScore === null).length,
  };

  return (
    <AdminDashboardClient
      initialJobs={store.syncJobs}
      initialReports={store.reviewReports}
      games={games}
      lastTrendingAt={trending.generatedAt}
      periodLabel={trending.periodLabel}
      dataQualityIssues={dataQualityIssues}
    />
  );
}
