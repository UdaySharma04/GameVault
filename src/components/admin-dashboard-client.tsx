'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Shield,
  RefreshCw,
  TrendingUp,
  Star,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  Database,
} from 'lucide-react';
import type { NormalizedGame, ReviewReport, SyncJobRecord } from '@/lib/types';
import { useToast } from '@/components/providers';
import { formatRelativeTime } from '@/lib/utils';

interface AdminDashboardClientProps {
  initialJobs: SyncJobRecord[];
  initialReports: ReviewReport[];
  games: NormalizedGame[];
  lastTrendingAt: string;
  periodLabel: string;
  dataQualityIssues: {
    missingArtwork: number;
    missingDescriptions: number;
    missingCriticScore: number;
  };
}

export function AdminDashboardClient({
  initialJobs,
  initialReports,
  games,
  lastTrendingAt,
  periodLabel,
  dataQualityIssues,
}: AdminDashboardClientProps) {
  const { toast } = useToast();
  const [jobs, setJobs] = useState(initialJobs);
  const [featuredMap, setFeaturedMap] = useState<Record<string, boolean>>(
    Object.fromEntries(games.map((g) => [g.slug, g.isFeatured]))
  );
  const [runningSync, setRunningSync] = useState(false);
  const [runningTrending, setRunningTrending] = useState(false);
  const [trendingTime, setTrendingTime] = useState(lastTrendingAt);

  const triggerSync = async () => {
    setRunningSync(true);
    try {
      const res = await fetch('/api/admin/sync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Sync failed.', 'error');
        return;
      }
      setJobs((prev) => [data.job, ...prev]);
      toast('Catalogue synchronization completed.', 'success');
    } finally {
      setRunningSync(false);
    }
  };

  const triggerTrending = async () => {
    setRunningTrending(true);
    try {
      const res = await fetch('/api/admin/trending', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Trending refresh failed.', 'error');
        return;
      }
      setTrendingTime(data.snapshot.generatedAt);
      toast(`Weekly trending refreshed (${data.snapshot.entries.length} titles).`, 'success');
    } finally {
      setRunningTrending(false);
    }
  };

  const toggleFeatured = async (slug: string) => {
    const next = !featuredMap[slug];
    setFeaturedMap((prev) => ({ ...prev, [slug]: next }));
    const res = await fetch('/api/admin/featured', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameSlug: slug, isFeatured: next }),
    });
    if (res.ok) {
      toast(`${next ? 'Featured' : 'Unfeatured'} game on homepage.`, 'success');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/8 pb-7 md:flex-row md:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4A853]">
            <Shield className="h-3.5 w-3.5" />
            Protected Console
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F5F6F8] sm:text-4xl">
            GameVault Admin
          </h1>
          <p className="mt-1 text-sm text-[#A1A7B3]">
            Automated catalog synchronization, weekly trending control, featured curation, and data quality monitoring.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={runningSync}
            onClick={triggerSync}
            className="inline-flex items-center gap-2 rounded-xl bg-[#D4A853] px-4 py-2.5 text-xs font-semibold text-[#090A0C] hover:bg-[#E2BA6A] disabled:opacity-60"
          >
            {runningSync ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Run Catalog Sync
          </button>
          <button
            type="button"
            disabled={runningTrending}
            onClick={triggerTrending}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-[#F2F3F5] hover:border-[#D4A853]/50 disabled:opacity-60"
          >
            {runningTrending ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4 text-[#D4A853]" />}
            Refresh Weekly Trending
          </button>
        </div>
      </div>

      {/* Overview KPIs */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card rounded-2xl p-5">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E8594]">
            Indexed Games
          </span>
          <p className="mt-2 font-display text-3xl font-semibold text-[#F2F3F5]">{games.length}</p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E8594]">
            Trending Period
          </span>
          <p className="mt-2 truncate text-sm font-semibold text-[#D4A853]">{periodLabel}</p>
          <p className="mt-0.5 font-mono text-[10px] text-[#6C7280]">
            Updated {formatRelativeTime(trendingTime)}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E8594]">
            Data Quality Issues
          </span>
          <p className="mt-2 font-display text-3xl font-semibold text-[#6AB08A]">
            {dataQualityIssues.missingArtwork + dataQualityIssues.missingDescriptions}
          </p>
          <p className="font-mono text-[10px] text-[#6C7280]">
            {dataQualityIssues.missingArtwork} art · {dataQualityIssues.missingDescriptions} desc
          </p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E8594]">
            Open Reports
          </span>
          <p className="mt-2 font-display text-3xl font-semibold text-[#F2F3F5]">
            {initialReports.filter((r) => r.status === 'open').length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sync Job History */}
        <section className="surface-card rounded-2xl p-6 lg:col-span-7">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-[#F2F3F5]">
            <Database className="h-4 w-4 text-[#D4A853]" />
            Synchronization Job History
          </h2>
          {jobs.length === 0 ? (
            <p className="text-sm text-[#8C93A1]">No sync jobs recorded yet. Click &ldquo;Run Catalog Sync&rdquo; above.</p>
          ) : (
            <div className="space-y-2.5">
              {jobs.slice(0, 12).map((job) => (
                <div
                  key={job.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#090A0C] px-4 py-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    {job.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#6AB08A]" />
                    ) : job.status === 'failed' ? (
                      <XCircle className="h-4 w-4 text-[#C96A6A]" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-[#D4A853]" />
                    )}
                    <div>
                      <p className="font-mono font-medium text-[#F2F3F5]">{job.jobType}</p>
                      <p className="text-[11px] text-[#6C7280]">
                        Triggered by {job.triggeredBy} · {formatRelativeTime(job.startedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono text-[11px] text-[#9CA3AF]">
                    <p>{job.itemsProcessed} scanned</p>
                    {job.errorMessage && <p className="text-[#C96A6A]">{job.errorMessage}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Featured Curation */}
        <section className="surface-card rounded-2xl p-6 lg:col-span-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-[#F2F3F5]">
            <Star className="h-4 w-4 text-[#D4A853]" />
            Featured Homepage Games
          </h2>
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {games.slice(0, 20).map((g) => {
              const isFeat = Boolean(featuredMap[g.slug]);
              return (
                <div
                  key={g.slug}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#090A0C] px-3.5 py-2.5"
                >
                  <Link
                    href={`/games/${g.slug}`}
                    className="truncate text-xs font-medium text-[#E5E7EB] hover:text-[#D4A853]"
                  >
                    {g.title}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFeatured(g.slug)}
                    className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                      isFeat
                        ? 'border-[#D4A853] bg-[#D4A853]/15 text-[#D4A853]'
                        : 'border-white/10 text-[#6C7280] hover:text-[#F2F3F5]'
                    }`}
                  >
                    {isFeat ? 'Featured' : 'Feature'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
