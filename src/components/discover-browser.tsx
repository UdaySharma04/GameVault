'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, SlidersHorizontal, X, RotateCcw } from 'lucide-react';
import type { NormalizedGame, GamePerspective, ReleaseStatus } from '@/lib/types';
import { PERSPECTIVE_LABELS } from '@/lib/types';
import { GameCard, GameCardSkeleton } from '@/components/game-card';
import { EDITORIAL_EASE } from '@/components/motion-primitives';

interface Facets {
  genres: string[];
  platforms: string[];
  years: number[];
  modes: string[];
  franchises: Array<{ slug: string; name: string }>;
}

interface DiscoverBrowserProps {
  initialItems: NormalizedGame[];
  initialTotal: number;
  initialTotalPages: number;
  facets: Facets;
  heading?: string;
  subheading?: string;
  defaultSort?: string;
}

export function DiscoverBrowser({
  initialItems,
  initialTotal,
  initialTotalPages,
  facets,
  heading = 'Discover Games',
  subheading = 'Search by title, developer, publisher, genre, franchise, or platform with multi-facet precision.',
  defaultSort = 'popularity',
}: DiscoverBrowserProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [genre, setGenre] = useState(searchParams.get('genre') || 'all');
  const [platform, setPlatform] = useState(searchParams.get('platform') || 'all');
  const [franchise, setFranchise] = useState(searchParams.get('franchise') || 'all');
  const [year, setYear] = useState(searchParams.get('year') || 'all');
  const [status, setStatus] = useState<ReleaseStatus | 'all'>(
    (searchParams.get('status') as ReleaseStatus | 'all') || 'all'
  );
  const [mode, setMode] = useState(searchParams.get('mode') || 'all');
  const [perspective, setPerspective] = useState<GamePerspective | 'all'>(
    (searchParams.get('perspective') as GamePerspective | 'all') || 'all'
  );
  const [multiplayer, setMultiplayer] = useState<'all' | 'yes' | 'no'>(
    (searchParams.get('multiplayer') as 'all' | 'yes' | 'no') || 'all'
  );
  const [minRating, setMinRating] = useState(Number(searchParams.get('minRating') || 0));
  const [sort, setSort] = useState(searchParams.get('sort') || defaultSort);
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const [items, setItems] = useState<NormalizedGame[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loading, setLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (genre !== 'all') params.set('genre', genre);
    if (platform !== 'all') params.set('platform', platform);
    if (franchise !== 'all') params.set('franchise', franchise);
    if (year !== 'all') params.set('year', year);
    if (status !== 'all') params.set('status', status);
    if (mode !== 'all') params.set('mode', mode);
    if (perspective !== 'all') params.set('perspective', perspective);
    if (multiplayer !== 'all') params.set('multiplayer', multiplayer);
    if (minRating > 0) params.set('minRating', String(minRating));
    if (sort !== 'popularity') params.set('sort', sort);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.replace(qs ? `?${qs}` : window.location.pathname, { scroll: false });

    try {
      const res = await fetch(`/api/games?${qs}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [q, genre, platform, franchise, year, status, mode, perspective, multiplayer, minRating, sort, page, router]);

  useEffect(() => {
    if (!hydrated) {
      setHydrated(true);
      return;
    }
    const timer = setTimeout(fetchResults, 180);
    return () => clearTimeout(timer);
  }, [fetchResults, hydrated]);

  const activeFilterCount = [
    genre !== 'all',
    platform !== 'all',
    franchise !== 'all',
    year !== 'all',
    status !== 'all',
    mode !== 'all',
    perspective !== 'all',
    multiplayer !== 'all',
    minRating > 0,
  ].filter(Boolean).length;

  const resetAll = () => {
    setQ('');
    setGenre('all');
    setPlatform('all');
    setFranchise('all');
    setYear('all');
    setStatus('all');
    setMode('all');
    setPerspective('all');
    setMultiplayer('all');
    setMinRating(0);
    setSort(defaultSort);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/8 pb-7 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4A853]">
            Database Explorer
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F2F3F5] sm:text-5xl">
            {heading}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A7B3] sm:text-[15px]">{subheading}</p>
        </div>
        <div className="font-mono text-xs text-[#8C93A1]">
          <span className="tabular-nums text-[#F2F3F5]">{total}</span> matching titles
        </div>
      </div>

      {/* Search + Sort + Filter Bar */}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6C7280]" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by title, developer, publisher, franchise..."
            className="w-full rounded-xl border border-white/10 bg-[#111317] py-3 pr-10 pl-11 text-sm text-[#F2F3F5] placeholder:text-[#6C7280] focus:border-[#D4A853] focus:outline-none"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ('');
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6C7280] hover:text-[#F2F3F5]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Sort games"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#111317] px-3.5 py-3 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="critic">Sort: Critic Score</option>
            <option value="rating">Sort: Community Rating</option>
            <option value="release_desc">Sort: Release Date (Newest)</option>
            <option value="release_asc">Sort: Release Date (Oldest)</option>
            <option value="title_asc">Sort: Alphabetical (A–Z)</option>
          </select>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
              filtersOpen || activeFilterCount > 0
                ? 'border-[#D4A853]/50 bg-[#D4A853]/12 text-[#D4A853]'
                : 'border-white/10 bg-[#111317] text-[#E5E7EB] hover:border-white/25'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#D4A853] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#090A0C]">
                {activeFilterCount}
              </span>
            )}
          </button>

          {(activeFilterCount > 0 || q) && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-sm text-[#9CA3AF] transition-colors hover:text-[#F2F3F5]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Expandable Multi-Facet Filter Panel */}
      <AnimatePresence initial={false}>
        {filtersOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            className="overflow-hidden"
          >
            <div className="surface-card mb-8 grid grid-cols-1 gap-4 rounded-2xl p-5 sm:grid-cols-2 lg:grid-cols-4">
              <FilterSelect
                label="Genre"
                value={genre}
                onChange={(v) => { setGenre(v); setPage(1); }}
                options={facets.genres.map((g) => ({ value: g.toLowerCase().replace(/[^a-z0-9]+/g, '-'), label: g }))}
              />
              <FilterSelect
                label="Platform"
                value={platform}
                onChange={(v) => { setPlatform(v); setPage(1); }}
                options={facets.platforms.map((p) => ({ value: p.toLowerCase().replace(/[^a-z0-9]+/g, '-'), label: p }))}
              />
              <FilterSelect
                label="Franchise"
                value={franchise}
                onChange={(v) => { setFranchise(v); setPage(1); }}
                options={facets.franchises.map((f) => ({ value: f.slug, label: f.name }))}
              />
              <FilterSelect
                label="Release Year"
                value={year}
                onChange={(v) => { setYear(v); setPage(1); }}
                options={[
                  ...facets.years.map((y) => ({ value: String(y), label: String(y) })),
                  { value: 'classic', label: 'Classic (Pre-2018)' },
                ]}
              />
              <FilterSelect
                label="Release Status"
                value={status}
                onChange={(v) => { setStatus(v as ReleaseStatus | 'all'); setPage(1); }}
                options={[
                  { value: 'released', label: 'Released' },
                  { value: 'upcoming', label: 'Upcoming' },
                ]}
              />
              <FilterSelect
                label="Game Mode"
                value={mode}
                onChange={(v) => { setMode(v); setPage(1); }}
                options={facets.modes.map((m) => ({ value: m, label: m }))}
              />
              <FilterSelect
                label="Perspective"
                value={perspective}
                onChange={(v) => { setPerspective(v as GamePerspective | 'all'); setPage(1); }}
                options={Object.entries(PERSPECTIVE_LABELS).map(([k, v]) => ({ value: k, label: v }))}
              />
              <FilterSelect
                label="Multiplayer"
                value={multiplayer}
                onChange={(v) => { setMultiplayer(v as 'all' | 'yes' | 'no'); setPage(1); }}
                options={[
                  { value: 'yes', label: 'Multiplayer / Co-op' },
                  { value: 'no', label: 'Single-player only' },
                ]}
              />
              <div className="sm:col-span-2 lg:col-span-4">
                <div className="flex items-center justify-between text-xs text-[#A1A7B3]">
                  <span className="font-mono uppercase tracking-[0.14em]">
                    Minimum Community Rating
                  </span>
                  <span className="tabular-nums font-mono text-[#D4A853]">
                    {minRating > 0 ? `${minRating.toFixed(1)} ★ +` : 'Any rating'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4.8}
                  step={0.2}
                  value={minRating}
                  onChange={(e) => {
                    setMinRating(Number(e.target.value));
                    setPage(1);
                  }}
                  className="mt-2 h-1.5 w-full cursor-pointer accent-[#D4A853]"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Genre Pill Bar */}
      <div className="no-scrollbar mb-8 flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => { setGenre('all'); setPage(1); }}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
            genre === 'all'
              ? 'border-[#D4A853] bg-[#D4A853]/15 text-[#D4A853]'
              : 'border-white/10 bg-white/[0.03] text-[#9CA3AF] hover:text-[#F2F3F5]'
          }`}
        >
          All Genres
        </button>
        {facets.genres.map((g) => {
          const slug = g.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          return (
            <button
              key={slug}
              type="button"
              onClick={() => { setGenre(genre === slug ? 'all' : slug); setPage(1); }}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                genre === slug
                  ? 'border-[#D4A853] bg-[#D4A853]/15 text-[#D4A853]'
                  : 'border-white/10 bg-white/[0.03] text-[#9CA3AF] hover:text-[#F2F3F5]'
              }`}
            >
              {g}
            </button>
          );
        })}
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
          {Array.from({ length: 12 }).map((_, i) => (
            <GameCardSkeleton key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center rounded-2xl px-6 py-20 text-center">
          <Search className="h-8 w-8 text-[#4F5563]" />
          <h3 className="mt-4 font-display text-lg font-semibold text-[#F2F3F5]">
            No games match these filters
          </h3>
          <p className="mt-1.5 max-w-sm text-sm text-[#8C93A1]">
            Try broadening your search keywords or resetting active facets.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-5 rounded-xl bg-[#D4A853] px-5 py-2.5 text-sm font-semibold text-[#090A0C] hover:bg-[#E0B96A]"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
          {items.map((game, i) => (
            <GameCard key={game.slug} game={game} index={i} showReleaseBadge />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-12 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => { setPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="rounded-xl border border-white/10 bg-[#111317] px-4 py-2 text-sm text-[#E5E7EB] transition-colors hover:border-white/25 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-4 font-mono text-xs text-[#9CA3AF]">
            Page <span className="text-[#F2F3F5]">{page}</span> of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => { setPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="rounded-xl border border-white/10 bg-[#111317] px-4 py-2 text-sm text-[#E5E7EB] transition-colors hover:border-white/25 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-[#7E8594]">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
      >
        <option value="all">All</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
