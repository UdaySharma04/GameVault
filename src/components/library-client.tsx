'use client';

import { useEffect, useState, useCallback, type FormEvent } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Bookmark,
  Clock,
  Star,
  Plus,
  Trash2,
  Lock,
  Globe,
  BarChart3,
  FolderOpen,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import type {
  CollectionEntry,
  LibraryStatus,
  NormalizedGame,
} from '@/lib/types';
import { LIBRARY_STATUS_META } from '@/lib/types';
import { useAuth, useToast } from '@/components/providers';
import { GameImage } from '@/components/game-image';
import { StarRating } from '@/components/star-rating';

interface EnrichedLibraryItem {
  id: string;
  gameSlug: string;
  status: LibraryStatus;
  personalNotes: string;
  hoursPlayed: number;
  updatedAt: string;
  game: NormalizedGame;
  myRating: number | null;
}

interface LibraryStats {
  totalGames: number;
  wantToPlay: number;
  currentlyPlaying: number;
  completed: number;
  onHold: number;
  dropped: number;
  totalHours: number;
  ratingsCount: number;
  avgRating: number;
  topGenres: Array<{ name: string; count: number }>;
}

export function LibraryClient() {
  const { user, openAuthModal } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<EnrichedLibraryItem[]>([]);
  const [collections, setCollections] = useState<CollectionEntry[]>([]);
  const [stats, setStats] = useState<LibraryStats | null>(null);
  const [filter, setFilter] = useState<LibraryStatus | 'all'>('all');
  const [activeView, setActiveView] = useState<'shelf' | 'collections' | 'stats'>('shelf');

  const [newColTitle, setNewColTitle] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newColPublic, setNewColPublic] = useState(true);
  const [creatingCol, setCreatingCol] = useState(false);

  const loadLibrary = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/library', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries || []);
        setCollections(data.collections || []);
        setStats(data.stats || null);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const updateStatus = async (item: EnrichedLibraryItem, status: LibraryStatus) => {
    const res = await fetch('/api/library', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameSlug: item.gameSlug,
        status,
        personalNotes: item.personalNotes,
        hoursPlayed: item.hoursPlayed,
      }),
    });
    if (res.ok) {
      toast(`Moved ${item.game.title} to ${LIBRARY_STATUS_META[status].label}.`, 'success');
      loadLibrary();
    }
  };

  const removeItem = async (gameSlug: string, title: string) => {
    const res = await fetch(`/api/library?gameSlug=${encodeURIComponent(gameSlug)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      toast(`Removed ${title} from your library.`, 'info');
      loadLibrary();
    }
  };

  const handleCreateCollection = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingCol(true);
    try {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newColTitle,
          description: newColDesc,
          isPublic: newColPublic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not create collection.', 'error');
        return;
      }
      setNewColTitle('');
      setNewColDesc('');
      toast(`Created "${data.collection.title}".`, 'success');
      loadLibrary();
    } finally {
      setCreatingCol(false);
    }
  };

  const handleDeleteCollection = async (id: string, title: string) => {
    const res = await fetch(`/api/collections?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      toast(`Deleted "${title}".`, 'info');
      loadLibrary();
    }
  };

  if (!user) {
    return (
      <div className="mx-auto flex min-h-[78vh] max-w-2xl flex-col items-center justify-center px-4 pt-24 pb-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D4A853]/35 bg-[#D4A853]/12 text-[#D4A853]">
          <Bookmark className="h-7 w-7" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F2F3F5] sm:text-4xl">
          Your personal gaming archive
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#A1A7B3] sm:text-[15px]">
          Organize games across Want to Play, Currently Playing, Completed, On Hold, and Dropped. Rate titles, write private notes, create public or private collections, and visualize your gaming statistics.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuthModal('register')}
            className="rounded-xl bg-[#D4A853] px-6 py-3 text-sm font-semibold text-[#090A0C] transition-colors hover:bg-[#E0B96A]"
          >
            Create Free Account
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-medium text-[#F2F3F5] transition-colors hover:border-white/30"
          >
            Sign In
          </button>
        </div>
        <p className="mt-6 rounded-xl border border-white/6 bg-white/[0.02] px-4 py-2 font-mono text-[11px] text-[#7E8594]">
          Demo admin (Local Dev Mode): <span className="text-[#D4A853]">elena@gamevault.local</span> / <span className="text-[#E5E7EB]">gamevault-demo-1</span>
        </p>
      </div>
    );
  }

  const filtered = filter === 'all' ? entries : entries.filter((e) => e.status === filter);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/8 pb-7 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4A853]">
            @{user.username}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F2F3F5] sm:text-5xl">
            {user.displayName}&apos;s Library
          </h1>
          <p className="mt-2 text-sm text-[#A1A7B3]">
            Track completion status, hours played, personal notes, and curated collections.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/10 bg-[#111317] p-1">
          {([
            { id: 'shelf', label: 'Library', icon: Bookmark },
            { id: 'collections', label: `Collections (${collections.length})`, icon: FolderOpen },
            { id: 'stats', label: 'Statistics', icon: BarChart3 },
          ] as const).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveView(t.id)}
                className={`relative inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
                  activeView === t.id ? 'text-[#F2F3F5]' : 'text-[#8C93A1] hover:text-[#E5E7EB]'
                }`}
              >
                {activeView === t.id && (
                  <motion.span
                    layoutId="library-view-pill"
                    className="absolute inset-0 rounded-lg bg-[#1D2129]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5 text-[#D4A853]" />
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick KPI Strip */}
      {stats && (
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <StatCard label="Tracked Games" value={String(stats.totalGames)} icon={<Bookmark className="h-4 w-4 text-[#D4A853]" />} />
          <StatCard label="Completed" value={String(stats.completed)} icon={<CheckCircle2 className="h-4 w-4 text-[#6AB08A]" />} />
          <StatCard label="Hours Logged" value={`${stats.totalHours}h`} icon={<Clock className="h-4 w-4 text-[#5BA4CF]" />} />
          <StatCard label="Average Rating" value={stats.avgRating > 0 ? stats.avgRating.toFixed(1) : '—'} icon={<Star className="h-4 w-4 text-[#D4A853]" />} />
        </div>
      )}

      {loading && !entries.length ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#D4A853]" />
        </div>
      ) : activeView === 'shelf' ? (
        <>
          {/* Category Filter Pills */}
          <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium ${
                filter === 'all'
                  ? 'border-[#D4A853] bg-[#D4A853]/15 text-[#D4A853]'
                  : 'border-white/10 bg-white/[0.03] text-[#9CA3AF]'
              }`}
            >
              All ({entries.length})
            </button>
            {(Object.keys(LIBRARY_STATUS_META) as LibraryStatus[]).map((status) => {
              const meta = LIBRARY_STATUS_META[status];
              const count = entries.filter((e) => e.status === status).length;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilter(status)}
                  style={
                    filter === status
                      ? { borderColor: meta.color, backgroundColor: meta.bg, color: meta.color }
                      : undefined
                  }
                  className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium ${
                    filter === status ? '' : 'border-white/10 bg-white/[0.03] text-[#9CA3AF]'
                  }`}
                >
                  {meta.label} ({count})
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <div className="surface-card flex flex-col items-center justify-center rounded-2xl px-6 py-20 text-center">
              <Bookmark className="h-8 w-8 text-[#4F5563]" />
              <h2 className="mt-4 font-display text-lg font-semibold text-[#F2F3F5]">
                Your shelf is empty here
              </h2>
              <p className="mt-1 max-w-sm text-sm text-[#8C93A1]">
                Visit any game page to track it, log hours played, and save private notes.
              </p>
              <Link
                href="/discover"
                className="mt-5 rounded-xl bg-[#D4A853] px-5 py-2.5 text-sm font-semibold text-[#090A0C]"
              >
                Explore Games
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((item) => {
                const meta = LIBRARY_STATUS_META[item.status];
                return (
                  <div
                    key={item.id}
                    className="surface-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
                  >
                    <Link
                      href={`/games/${item.gameSlug}`}
                      className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-[#1A1D24]"
                    >
                      <GameImage src={item.game.artwork.cover} alt={item.game.title} />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/games/${item.gameSlug}`}
                        className="font-display text-lg font-semibold text-[#F2F3F5] hover:text-[#D4A853]"
                      >
                        {item.game.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#8C93A1]">
                        <span>{item.game.releaseYear || 'TBA'}</span>
                        <span>{item.hoursPlayed}h logged</span>
                        {item.myRating && <StarRating value={item.myRating} size="sm" readonly showValue />}
                      </div>
                      {item.personalNotes && (
                        <p className="mt-2 line-clamp-1 text-xs italic text-[#9CA3AF]">
                          &ldquo;{item.personalNotes}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <select
                        aria-label={`Change status for ${item.game.title}`}
                        value={item.status}
                        onChange={(e) => updateStatus(item, e.target.value as LibraryStatus)}
                        style={{ color: meta.color, borderColor: `${meta.color}55` }}
                        className="rounded-xl border bg-[#090A0C] px-3 py-2 text-xs font-medium focus:outline-none"
                      >
                        {(Object.keys(LIBRARY_STATUS_META) as LibraryStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {LIBRARY_STATUS_META[s].label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeItem(item.gameSlug, item.game.title)}
                        aria-label={`Remove ${item.game.title}`}
                        className="rounded-xl border border-white/10 p-2 text-[#8C93A1] hover:border-[#C96A6A]/50 hover:text-[#C96A6A]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : activeView === 'collections' ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleCreateCollection}
            className="surface-card h-fit space-y-4 rounded-2xl p-6 lg:col-span-4"
          >
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#F2F3F5]">
              <Plus className="h-4 w-4 text-[#D4A853]" />
              New Collection
            </h2>
            <input
              type="text"
              required
              value={newColTitle}
              onChange={(e) => setNewColTitle(e.target.value)}
              placeholder="Collection title (e.g. Comfort RPGs)"
              className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
            />
            <textarea
              rows={3}
              value={newColDesc}
              onChange={(e) => setNewColDesc(e.target.value)}
              placeholder="Short description of what connects these titles..."
              className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#A1A7B3]">
              <input
                type="checkbox"
                checked={newColPublic}
                onChange={(e) => setNewColPublic(e.target.checked)}
                className="accent-[#D4A853]"
              />
              Make collection public in Community
            </label>
            <button
              type="submit"
              disabled={creatingCol}
              className="w-full rounded-xl bg-[#D4A853] py-2.5 text-sm font-semibold text-[#090A0C] hover:bg-[#E0B96A] disabled:opacity-60"
            >
              {creatingCol ? 'Creating...' : 'Create Collection'}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-8">
            {collections.length === 0 ? (
              <div className="surface-card rounded-2xl p-12 text-center text-sm text-[#8C93A1]">
                Create your first themed list, then add games from any game detail page.
              </div>
            ) : (
              collections.map((col) => (
                <div key={col.id} className="surface-card rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] text-[#8C93A1]">
                        {col.isPublic ? (
                          <span className="inline-flex items-center gap-1 text-[#6AB08A]">
                            <Globe className="h-3 w-3" /> Public
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#D4A853]">
                            <Lock className="h-3 w-3" /> Private
                          </span>
                        )}
                        <span>· {col.items.length} games</span>
                      </div>
                      <Link
                        href={`/collections/${col.id}`}
                        className="mt-1 inline-block font-display text-lg font-semibold text-[#F2F3F5] hover:text-[#D4A853]"
                      >
                        {col.title}
                      </Link>
                      <p className="mt-1 text-xs text-[#9CA3AF]">{col.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCollection(col.id, col.title)}
                      className="rounded-lg p-2 text-[#6C7280] hover:bg-white/5 hover:text-[#C96A6A]"
                      aria-label={`Delete ${col.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {col.items.length > 0 && (
                    <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
                      {col.items.map((item) => (
                        <Link
                          key={item.gameSlug}
                          href={`/games/${item.gameSlug}`}
                          className="aspect-[2/3] overflow-hidden rounded-lg bg-[#1A1D24]"
                        >
                          <GameImage src={item.gameCover} alt={item.gameTitle || item.gameSlug} />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* Statistics View */
        stats && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="surface-card rounded-2xl p-6">
              <h2 className="mb-5 font-display text-lg font-semibold text-[#F2F3F5]">
                Library Breakdown
              </h2>
              <div className="space-y-4">
                {(Object.keys(LIBRARY_STATUS_META) as LibraryStatus[]).map((status) => {
                  const meta = LIBRARY_STATUS_META[status];
                  const count =
                    status === 'want_to_play'
                      ? stats.wantToPlay
                      : status === 'currently_playing'
                        ? stats.currentlyPlaying
                        : status === 'completed'
                          ? stats.completed
                          : status === 'on_hold'
                            ? stats.onHold
                            : stats.dropped;
                  const pct = stats.totalGames ? Math.round((count / stats.totalGames) * 100) : 0;
                  return (
                    <div key={status}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-[#E5E7EB]">{meta.label}</span>
                        <span className="tabular-nums font-mono text-[#8C93A1]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: meta.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="surface-card rounded-2xl p-6">
              <h2 className="mb-5 font-display text-lg font-semibold text-[#F2F3F5]">
                Top Played Genres
              </h2>
              {stats.topGenres.length === 0 ? (
                <p className="text-sm text-[#8C93A1]">Add games to see your genre profile.</p>
              ) : (
                <div className="space-y-4">
                  {stats.topGenres.map((g) => {
                    const max = stats.topGenres[0].count || 1;
                    return (
                      <div key={g.name}>
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="font-medium text-[#E5E7EB]">{g.name}</span>
                          <span className="tabular-nums font-mono text-[#D4A853]">
                            {g.count} {g.count === 1 ? 'title' : 'titles'}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-[#D4A853]"
                            style={{ width: `${Math.round((g.count / max) * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="surface-card rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E8594]">
          {label}
        </span>
        {icon}
      </div>
      <p className="mt-2 tabular-nums font-display text-2xl font-semibold text-[#F2F3F5] sm:text-3xl">
        {value}
      </p>
    </div>
  );
}
