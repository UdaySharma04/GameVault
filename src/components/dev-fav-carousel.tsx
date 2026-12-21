'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight } from 'lucide-react';
import type { NormalizedGame } from '@/lib/types';
import { DEV_FAV_META } from '@/data/dev-favorites';
import { GameImage } from '@/components/game-image';
import { EDITORIAL_EASE } from '@/components/motion-primitives';

export interface DevFavCardData {
  order: number;
  label: string;
  shortNote: string;
  game: NormalizedGame;
}

function DevFavCard({ item, index }: { item: DevFavCardData; index: number }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [hovering, setHovering] = useState(false);

  const isWide = index % 3 === 0;
  const { game } = item;

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 7,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const reset = () => {
    setHovering(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.04, 0.28), ease: EDITORIAL_EASE }}
      style={{ perspective: 1000 }}
      className={`group shrink-0 snap-start ${
        isWide
          ? 'w-[300px] sm:w-[390px] lg:w-[440px]'
          : 'w-[220px] sm:w-[252px] lg:w-[268px]'
      }`}
    >
      <Link href={`/games/${game.slug}`} className="block focus:outline-none">
        <div
          ref={cardRef}
          onMouseEnter={() => setHovering(true)}
          onMouseMove={onMove}
          onMouseLeave={reset}
          style={{
            transform: hovering
              ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(8px) scale(1.018)`
              : 'rotateX(0deg) rotateY(0deg) translateZ(0px) scale(1)',
            transition: hovering
              ? 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 260ms ease'
              : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 420ms ease',
          }}
          className={`relative overflow-hidden rounded-2xl border border-[#D4A853]/20 bg-[#111317] shadow-xl shadow-black/55 transition-colors duration-300 group-hover:border-[#D4A853]/65 group-hover:shadow-[0_24px_60px_-15px_rgba(212,168,83,0.28)] ${
            isWide ? 'h-[340px] sm:h-[385px]' : 'h-[340px] sm:h-[385px]'
          }`}
        >
          <GameImage
            src={isWide ? game.artwork.hero || game.artwork.header : game.artwork.cover}
            fallbackSrc={game.artwork.cover || game.artwork.header}
            alt={item.label}
            label={item.label}
            imgClassName="object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.08]"
          />

          {/* Specular pointer sheen */}
          <div
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(245,224,176,0.16), transparent 55%)`,
            }}
          />

          {/* Dark cinematic overlays */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/45 to-[#090A0C]/20" />
          <div className="pointer-events-none absolute inset-0 bg-[#090A0C]/25 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

          {/* Top curation index badge */}
          <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D4A853]/40 bg-[#090A0C]/75 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#D4A853] backdrop-blur-sm">
              #{String(item.order).padStart(2, '0')}
            </span>
            <span className="rounded-md bg-[#090A0C]/75 px-2 py-0.5 font-mono text-[10px] text-[#E5E7EB] backdrop-blur-sm">
              {game.releaseYear || 'TBA'}
            </span>
          </div>

          {/* Bottom elegant info + hover title reveal */}
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D4A853]">
              {game.genres.slice(0, 2).join(' · ')}
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold leading-tight tracking-[-0.02em] text-[#F5F6F8] transition-all duration-300 sm:text-xl md:translate-y-1.5 md:opacity-85 md:group-hover:translate-y-0 md:group-hover:opacity-100">
              {item.label}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#C2C7D0] transition-all duration-300 md:max-h-0 md:translate-y-2 md:overflow-hidden md:opacity-0 md:group-hover:max-h-16 md:group-hover:translate-y-0 md:group-hover:opacity-100">
              {item.shortNote}
            </p>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function DevFavSection({ items }: { items: DevFavCardData[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const drag = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

  const updateBounds = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateBounds();
    window.addEventListener('resize', updateBounds);
    return () => window.removeEventListener('resize', updateBounds);
  }, [items.length]);

  const scroll = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.72, 360), behavior: 'smooth' });
  };

  if (!items.length) return null;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#D4A853]/20 bg-gradient-to-br from-[#13110D] via-[#0D0E12] to-[#0A0B0F] px-4 py-10 shadow-[0_24px_80px_-24px_rgba(212,168,83,0.16)] sm:px-8 sm:py-12">
      {/* Ambient gold glow accents */}
      <div
        className="pointer-events-none absolute -top-28 -left-24 h-72 w-72 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #D4A853 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -right-24 -bottom-28 h-72 w-72 rounded-full opacity-15 blur-3xl"
        style={{ background: 'radial-gradient(circle, #C28D38 0%, transparent 70%)' }}
      />

      {/* Header */}
      <div className="relative z-10 mb-7 flex flex-col justify-between gap-5 sm:mb-9 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A853]/40 bg-[#D4A853]/12 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4A853]">
            <Sparkles className="h-3 w-3" />
            {DEV_FAV_META.eyebrow}
          </span>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F5F6F8] sm:text-4xl lg:text-[42px]">
            {DEV_FAV_META.heading}
          </h2>
          <p className="mt-2 max-w-2xl text-sm italic text-[#C8CDD6] sm:text-[15px]">
            &ldquo;{DEV_FAV_META.tagline}&rdquo;
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs text-[#9CA3AF]">
            {items.length} handpicked titles
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scroll(-1)}
              disabled={!canPrev}
              aria-label="Scroll developer favourites left"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/50 text-[#F2F3F5] backdrop-blur-sm transition-colors hover:border-[#D4A853]/60 hover:text-[#D4A853] disabled:opacity-35"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scroll(1)}
              disabled={!canNext}
              aria-label="Scroll developer favourites right"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/50 text-[#F2F3F5] backdrop-blur-sm transition-colors hover:border-[#D4A853]/60 hover:text-[#D4A853] disabled:opacity-35"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <Link
            href="/discover?sort=critic"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4A853]/35 bg-[#D4A853]/10 px-4 py-2 text-xs font-semibold text-[#D4A853] transition-colors hover:bg-[#D4A853] hover:text-[#090A0C]"
          >
            Explore Vault <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Horizontal Draggable Cinematic Carousel */}
      <div
        ref={scrollerRef}
        onScroll={updateBounds}
        onPointerDown={(e) => {
          const el = scrollerRef.current;
          if (!el || e.pointerType === 'touch') return;
          drag.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const el = scrollerRef.current;
          if (!el || !drag.current.active) return;
          const dx = e.clientX - drag.current.startX;
          if (Math.abs(dx) > 5) drag.current.moved = true;
          el.scrollLeft = drag.current.scrollLeft - dx;
        }}
        onPointerUp={() => {
          drag.current.active = false;
        }}
        onPointerLeave={() => {
          drag.current.active = false;
        }}
        onClickCapture={(e) => {
          if (drag.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            drag.current.moved = false;
          }
        }}
        className="no-scrollbar relative z-10 flex cursor-grab snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3 active:cursor-grabbing sm:gap-5"
      >
        {items.map((item, idx) => (
          <DevFavCard key={item.game.slug} item={item} index={idx} />
        ))}
      </div>
    </section>
  );
}
