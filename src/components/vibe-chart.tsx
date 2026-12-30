'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Sparkles, X } from 'lucide-react';
import type { NormalizedGame } from '@/lib/types';
import { computeGameVibes, getSharedVibeTags } from '@/lib/vibes';
import { GameImage } from '@/components/game-image';
import { EDITORIAL_EASE } from '@/components/motion-primitives';

interface VibeChartProps {
  game: NormalizedGame;
  similarGames: NormalizedGame[];
}

const RADIUS = 68;
const STROKE = 18;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 3;

export function VibeChart({ game, similarGames }: VibeChartProps) {
  const slices = useMemo(() => computeGameVibes(game, 5), [game]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : slices[0];

  // Lock body scroll & close modal on Escape
  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen]);

  const segments = useMemo(() => {
    const out: Array<{
      label: string;
      color: string;
      percentage: number;
      dashLength: number;
      offset: number;
    }> = [];
    let cumulative = 0;
    const applyGap = slices.length > 1 ? GAP : 0;
    for (const s of slices) {
      const rawLength = (s.percentage / 100) * CIRCUMFERENCE;
      const dashLength = Math.max(2, rawLength - applyGap);
      out.push({
        label: s.label,
        color: s.color,
        percentage: s.percentage,
        dashLength,
        offset: -cumulative,
      });
      cumulative += rawLength;
    }
    return out;
  }, [slices]);

  return (
    <>
      <section className="surface-card flex h-full flex-col justify-between rounded-2xl p-5 sm:p-6">
        <div>
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4A853]">
                Genre & Theme DNA
              </p>
              <h3 className="mt-1 font-display text-lg font-semibold text-[#F2F3F5]">
                Vibe Chart
              </h3>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF]">
              100% Mix
            </span>
          </div>

          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
            {/* Animated Donut Chart */}
            <div className="relative h-44 w-44 shrink-0">
              <svg
                viewBox="0 0 180 180"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label={`Vibe chart composition for ${game.title}`}
              >
                <circle
                  cx="90"
                  cy="90"
                  r={RADIUS}
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth={STROKE}
                />
                {segments.map((seg, idx) => {
                  const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
                  const isFocused = hoveredIdx === idx;
                  return (
                    <motion.circle
                      key={seg.label}
                      cx="90"
                      cy="90"
                      r={RADIUS}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isFocused ? STROKE + 3 : STROKE}
                      strokeDasharray={`${seg.dashLength} ${CIRCUMFERENCE}`}
                      strokeLinecap="butt"
                      initial={{ strokeDashoffset: CIRCUMFERENCE, opacity: 0 }}
                      animate={{
                        strokeDashoffset: seg.offset,
                        opacity: isDimmed ? 0.35 : 1,
                      }}
                      transition={{
                        duration: 0.75,
                        delay: idx * 0.06,
                        ease: EDITORIAL_EASE,
                      }}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer transition-[stroke-width] duration-200"
                    />
                  );
                })}
              </svg>

              {/* Center Label */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
                <span
                  className="font-display text-2xl font-semibold tabular-nums leading-none"
                  style={{ color: activeSlice?.color || '#D4A853' }}
                >
                  {activeSlice?.percentage ?? 0}%
                </span>
                <span className="mt-1 line-clamp-2 text-[11px] font-medium leading-tight text-[#E5E7EB]">
                  {activeSlice?.label}
                </span>
                <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#6C7280]">
                  {activeSlice?.kind === 'theme' ? 'Theme' : 'Primary'}
                </span>
              </div>
            </div>

            {/* Interactive Legend */}
            <ul className="w-full flex-1 space-y-2.5">
              {slices.map((slice, idx) => {
                const isActive = hoveredIdx === idx;
                const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
                return (
                  <li
                    key={slice.label}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 transition-all ${
                      isActive
                        ? 'border-white/20 bg-white/[0.06]'
                        : 'border-white/[0.05] bg-white/[0.02] hover:border-white/15'
                    } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: slice.color,
                          boxShadow: isActive ? `0 0 8px ${slice.color}` : undefined,
                        }}
                      />
                      <span className="truncate text-xs font-medium text-[#E5E7EB]">
                        {slice.label}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#F2F3F5]">
                      {slice.percentage}%
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Find Similar Vibes CTA */}
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[#D4A853]/35 bg-[#D4A853]/12 px-4 py-2.5 text-xs font-semibold text-[#F5E0B0] transition-all hover:border-[#D4A853]/60 hover:bg-[#D4A853]/20"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#D4A853]" />
          Find Similar Vibes
        </button>
      </section>

      {/* Similar Vibes Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            key="similar-vibes-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={`Games with similar vibes to ${game.title}`}
            className="fixed inset-0 z-[98] flex items-center justify-center bg-black/88 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0D0F14] shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4A853]">
                    Matched By Vibe DNA
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-semibold text-[#F5F6F8]">
                    Games with similar vibes to {game.title}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {slices.slice(0, 4).map((s) => (
                      <span
                        key={s.label}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-[#D1D5DB]"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                        {s.label} · {s.percentage}%
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close similar vibes modal"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-[#E5E7EB] hover:bg-white/[0.12]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-y-auto p-5">
                {similarGames.length === 0 ? (
                  <div className="rounded-xl border border-white/8 bg-white/[0.02] p-10 text-center text-sm text-[#8C93A1]">
                    <Compass className="mx-auto mb-2 h-6 w-6 text-[#6C7280]" />
                    No closely matching games indexed yet for this vibe profile.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {similarGames.map((item) => {
                      const shared = getSharedVibeTags(game, item);
                      return (
                        <Link
                          key={item.slug}
                          href={`/games/${item.slug}`}
                          onClick={() => setModalOpen(false)}
                          className="group flex items-center gap-3.5 rounded-xl border border-white/[0.08] bg-[#12151C] p-3 transition-all hover:border-[#D4A853]/45 hover:bg-[#161A22]"
                        >
                          <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-[#090A0C]">
                            <GameImage src={item.artwork.cover} alt={item.title} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-sm font-semibold text-[#F2F3F5] group-hover:text-[#D4A853]">
                              {item.title}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] text-[#6C7280]">
                              {item.releaseYear || 'TBA'}
                              {item.criticScore ? ` · Critic ${item.criticScore}` : ''}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1">
                              {shared.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded bg-[#D4A853]/12 px-1.5 py-0.5 text-[10px] font-medium text-[#E5C57B]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
