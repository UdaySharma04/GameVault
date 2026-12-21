'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, ArrowUpRight, Layers, Loader2, Star } from 'lucide-react';
import { GameImage } from '@/components/game-image';
import { EDITORIAL_EASE } from '@/components/motion-primitives';

interface SearchResultGame {
  slug: string;
  title: string;
  cover: string;
  year: number | null;
  genres: string[];
  criticScore: number | null;
  communityRating: number;
  developers: string[];
}

interface SearchResultFranchise {
  slug: string;
  name: string;
  gameCount: number;
  cover: string;
}

interface ExternalHit {
  externalId: string;
  provider: 'steam' | 'rawg';
  title: string;
  slug: string;
  coverUrl: string;
  priceDisplay?: string | null;
}

export function GlobalSearch({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [games, setGames] = useState<SearchResultGame[]>([]);
  const [franchises, setFranchises] = useState<SearchResultFranchise[]>([]);
  const [external, setExternal] = useState<ExternalHit[]>([]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query)}&external=${query.trim().length >= 3 ? '1' : '0'}`,
          { signal: ctrl.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setGames(data.games || []);
          setFranchises(data.franchises || []);
          setExternal(data.external || []);
        }
      } catch {
        // Abort / ignore
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    onClose();
    router.push(q ? `/discover?q=${encodeURIComponent(q)}` : '/discover');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[85] flex items-start justify-center bg-black/75 px-4 pt-16 backdrop-blur-md sm:pt-24"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/12 bg-[#111317] shadow-2xl shadow-black/80"
            role="dialog"
            aria-modal="true"
            aria-label="Global game search"
          >
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-3 border-b border-white/8 px-5 py-4"
            >
              <Search className="h-5 w-5 shrink-0 text-[#D4A853]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search games, developers, genres, franchises, platforms..."
                className="w-full bg-transparent text-[15px] text-[#F2F3F5] placeholder:text-[#6C7280] focus:outline-none"
              />
              {loading && <Loader2 className="h-4 w-4 animate-spin text-[#6C7280]" />}
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="rounded-md p-1 text-[#6C7280] hover:bg-white/5 hover:text-[#F2F3F5]"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/10 px-2 py-0.5 font-mono text-[10px] text-[#8C93A1] hover:text-[#F2F3F5]"
              >
                ESC
              </button>
            </form>

            <div className="max-h-[65vh] overflow-y-auto p-3 sm:p-4">
              {franchises.length > 0 && (
                <div className="mb-4">
                  <p className="mb-2 px-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#6C7280]">
                    Franchises
                  </p>
                  <div className="space-y-1">
                    {franchises.map((f) => (
                      <Link
                        key={f.slug}
                        href={`/franchises/${f.slug}`}
                        onClick={onClose}
                        className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/5"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D4A853]/12 text-[#D4A853]">
                          <Layers className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#F2F3F5]">{f.name}</p>
                          <p className="text-xs text-[#6C7280]">{f.gameCount} indexed titles</p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-[#6C7280]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-2 px-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#6C7280]">
                  {query.trim() ? 'Catalog Results' : 'Trending in GameVault'}
                </p>
                {games.length === 0 && !loading ? (
                  <p className="px-3 py-6 text-center text-sm text-[#6C7280]">
                    No catalog matches for &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {games.map((g) => (
                      <Link
                        key={g.slug}
                        href={`/games/${g.slug}`}
                        onClick={onClose}
                        className="group flex items-center gap-3.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/5"
                      >
                        <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-[#1A1D24]">
                          <GameImage src={g.cover} alt={g.title} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#F2F3F5] transition-colors group-hover:text-[#D4A853]">
                            {g.title}
                          </p>
                          <p className="truncate text-xs text-[#8C93A1]">
                            {[g.year || 'TBA', g.developers[0], g.genres.join(' · ')]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-1 font-mono text-xs text-[#D4A853]">
                            <Star className="h-3 w-3 fill-[#D4A853]" />
                            {g.communityRating.toFixed(1)}
                          </span>
                          {g.criticScore && (
                            <span className="rounded-md bg-[#6AB08A]/15 px-2 py-1 font-mono text-xs font-medium text-[#6AB08A]">
                              {g.criticScore}
                            </span>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {external.length > 0 && (
                <div className="mt-4 border-t border-white/8 pt-4">
                  <p className="mb-2 px-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#6C7280]">
                    Live Store Index (Steam / RAWG)
                  </p>
                  <div className="space-y-1">
                    {external.map((item) => (
                      <Link
                        key={`${item.provider}-${item.externalId}`}
                        href={
                          item.provider === 'steam'
                            ? `/games/steam-${item.externalId}`
                            : `/discover?q=${encodeURIComponent(item.title)}`
                        }
                        onClick={onClose}
                        className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/5"
                      >
                        <div className="h-9 w-16 shrink-0 overflow-hidden rounded-md bg-[#1A1D24]">
                          <GameImage src={item.coverUrl} alt={item.title} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#F2F3F5]">
                            {item.title}
                          </p>
                          <p className="text-[11px] uppercase tracking-wider text-[#6C7280]">
                            {item.provider} live lookup
                            {item.priceDisplay ? ` · ${item.priceDisplay}` : ''}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-[#6C7280]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/8 bg-[#0C0E12] px-5 py-2.5 text-xs text-[#6C7280]">
              <span>Press Enter to explore full results</span>
              <Link
                href={query.trim() ? `/discover?q=${encodeURIComponent(query.trim())}` : '/discover'}
                onClick={onClose}
                className="font-medium text-[#D4A853] hover:underline"
              >
                Advanced Filters →
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
