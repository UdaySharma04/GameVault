'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
  Calendar,
  Plus,
} from 'lucide-react';
import type { NormalizedGame } from '@/lib/types';
import { GameImage } from '@/components/game-image';
import { EDITORIAL_EASE } from '@/components/motion-primitives';
import { getCriticColor } from '@/lib/utils';

const ROTATION_MS = 8500;

export function HeroShowcase({ games }: { games: NormalizedGame[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.15]);

  const active = games[activeIndex] || games[0];

  useEffect(() => {
    if (paused || games.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % games.length);
    }, ROTATION_MS);
    return () => clearInterval(timer);
  }, [paused, games.length]);

  const go = (dir: -1 | 1) => {
    setActiveIndex((prev) => (prev + dir + games.length) % games.length);
  };

  if (!active) return null;

  return (
    <section
      ref={sectionRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative flex min-h-[86vh] w-full items-end overflow-hidden bg-[#090A0C] sm:min-h-[90vh]"
    >
      {/* Background Cinematic Crossfade + Parallax */}
      <motion.div
        style={{ y: bgY }}
        className="pointer-events-none absolute inset-0"
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={active.slug}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: EDITORIAL_EASE }}
            className="absolute inset-0"
          >
            <div className="animate-hero-drift h-full w-full">
              <GameImage
                src={active.artwork.hero}
                fallbackSrc={active.artwork.header}
                alt={active.title}
                priority
                imgClassName="object-cover object-center"
              />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Layered cinema vignettes for crisp contrast & depth */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#090A0C] via-[#090A0C]/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/35 to-[#090A0C]/40" />
        <div
          className="absolute inset-0 opacity-45"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 18% 72%, rgba(212,168,83,0.10), transparent 70%)',
          }}
        />
      </motion.div>

      {/* Main Content */}
      <motion.div
        style={{ opacity: contentOpacity }}
        className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pt-32 pb-12 sm:px-6 sm:pb-16 lg:px-8"
      >
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.slug}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
              >
                {/* Eyebrow Metadata */}
                <div className="mb-4 flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A853]/35 bg-[#D4A853]/12 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#D4A853]">
                    Featured Spotlight
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#C8CDD6]">
                    <Calendar className="h-3.5 w-3.5 text-[#8C93A1]" />
                    {active.releaseDateDisplay}
                  </span>
                  <span className="text-[#4B5260]">·</span>
                  <span className="text-xs text-[#C8CDD6]">
                    {active.genres.slice(0, 3).join(' · ')}
                  </span>
                </div>

                {/* Title (always clean typography for consistent hierarchy, subtle logo badge if available) */}
                <h1 className="font-display text-4xl font-semibold leading-[1.03] tracking-[-0.035em] text-[#F5F6F8] sm:text-6xl lg:text-[66px]">
                  {active.title}
                </h1>

                {/* Scores Row */}
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 backdrop-blur-sm">
                    <Star className="h-4 w-4 fill-[#D4A853] text-[#D4A853]" />
                    <span className="tabular-nums font-mono text-sm font-semibold text-[#F2F3F5]">
                      {active.communityRating.toFixed(1)}
                    </span>
                    <span className="text-[11px] text-[#8C93A1]">Community</span>
                  </div>
                  {active.criticScore && (
                    <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 backdrop-blur-sm">
                      <span
                        className="tabular-nums font-mono text-sm font-bold"
                        style={{ color: getCriticColor(active.criticScore) }}
                      >
                        {active.criticScore}
                      </span>
                      <span className="text-[11px] text-[#8C93A1]">Metacritic</span>
                    </div>
                  )}
                  <span className="font-mono text-xs text-[#9CA3AF]">
                    {active.developers[0]}
                  </span>
                </div>

                {/* Description */}
                <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#C2C7D0] line-clamp-3 sm:text-[16px]">
                  {active.shortDescription}
                </p>

                {/* Actions */}
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/games/${active.slug}`}
                    className="group inline-flex items-center gap-2.5 rounded-xl bg-[#F2F3F5] px-6 py-3 text-sm font-semibold text-[#090A0C] transition-all hover:bg-[#D4A853]"
                  >
                    Explore Game
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href={`/games/${active.slug}#library-actions`}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-medium text-[#F2F3F5] backdrop-blur-sm transition-colors hover:border-white/30 hover:bg-white/[0.11]"
                  >
                    <Plus className="h-4 w-4 text-[#D4A853]" />
                    Track in Library
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Interactive Featured Switcher */}
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between lg:justify-end">
              <div className="mb-3 flex items-center gap-2">
                <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                  {String(activeIndex + 1).padStart(2, '0')} /{' '}
                  {String(games.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous featured game"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-black/45 text-[#E5E7EB] backdrop-blur-sm transition-colors hover:border-white/30 hover:bg-white/10"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next featured game"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-black/45 text-[#E5E7EB] backdrop-blur-sm transition-colors hover:border-white/30 hover:bg-white/10"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 lg:grid-cols-3">
              {games.map((g, i) => {
                const isSelected = i === activeIndex;
                return (
                  <button
                    key={g.slug}
                    type="button"
                    onClick={() => setActiveIndex(i)}
                    className={`group relative overflow-hidden rounded-lg border text-left transition-all duration-300 ${
                      isSelected
                        ? 'border-[#D4A853] ring-1 ring-[#D4A853]/40'
                        : 'border-white/10 opacity-60 hover:border-white/30 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-[16/9] w-full overflow-hidden bg-[#12151A]">
                      <GameImage
                        src={g.artwork.header}
                        fallbackSrc={g.artwork.hero}
                        alt={g.title}
                        imgClassName="transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-2 py-1.5">
                      <p className="truncate font-display text-[10px] font-medium text-[#F2F3F5]">
                        {g.title}
                      </p>
                    </div>
                    {isSelected && (
                      <motion.div
                        key={`progress-${active.slug}-${paused}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: paused ? 1 : 1 }}
                        transition={{ duration: paused ? 0.2 : ROTATION_MS / 1000, ease: 'linear' }}
                        style={{ transformOrigin: 'left' }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D4A853]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
