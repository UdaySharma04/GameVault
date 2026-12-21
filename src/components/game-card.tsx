'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Star, Calendar } from 'lucide-react';
import type { NormalizedGame } from '@/lib/types';
import { GameImage } from '@/components/game-image';
import { cn, getCriticColor } from '@/lib/utils';

interface GameCardProps {
  game: NormalizedGame;
  index?: number;
  variant?: 'portrait' | 'landscape';
  showReleaseBadge?: boolean;
  priority?: boolean;
}

export function GameCard({
  game,
  index = 0,
  variant = 'portrait',
  showReleaseBadge = false,
  priority = false,
}: GameCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [hovering, setHovering] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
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

  const resetTilt = () => {
    setHovering(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const useLandscape = variant === 'landscape' || !game.artwork.hasPortraitCover;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.48,
        delay: Math.min(index * 0.045, 0.32),
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{ perspective: 900 }}
      className="group relative"
    >
      <Link href={`/games/${game.slug}`} className="block focus:outline-none">
        <div
          ref={cardRef}
          onMouseEnter={() => setHovering(true)}
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
          style={{
            transform: hovering
              ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(6px) scale(1.02)`
              : 'rotateX(0deg) rotateY(0deg) translateZ(0px) scale(1)',
            transition: hovering
              ? 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 260ms ease'
              : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 420ms ease',
            transformStyle: 'preserve-3d',
          }}
          className={cn(
            'relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151A] shadow-lg shadow-black/40 group-hover:border-white/20 group-hover:shadow-2xl group-hover:shadow-black/75',
            variant === 'landscape' ? 'aspect-[16/9]' : 'aspect-[2/3]'
          )}
        >
          {/* Artwork */}
          <GameImage
            src={variant === 'landscape' ? game.artwork.header : game.artwork.cover}
            fallbackSrc={game.artwork.header || game.artwork.hero}
            alt={game.title}
            priority={priority}
            label={game.title}
            imgClassName={cn(
              'transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]',
              useLandscape && variant === 'portrait' ? 'object-cover' : ''
            )}
          />

          {/* Subtle pointer specular sheen */}
          <div
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.12), transparent 55%)`,
            }}
          />

          {/* Permanent subtle top-edge vignette for readable badges */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/70 via-black/25 to-transparent" />

          {/* Top badges */}
          <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
            {showReleaseBadge && game.releaseStatus === 'upcoming' ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#D4A853]/35 bg-[#090A0C]/80 px-2 py-0.5 font-mono text-[10px] font-medium text-[#D4A853] backdrop-blur-sm">
                <Calendar className="h-2.5 w-2.5" />
                {game.releaseDateDisplay}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#090A0C]/75 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#F2F3F5] backdrop-blur-sm">
                <Star className="h-2.5 w-2.5 fill-[#D4A853] text-[#D4A853]" />
                {game.communityRating.toFixed(1)}
              </span>
            )}

            {game.criticScore && (
              <span
                className="rounded-md bg-[#090A0C]/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold backdrop-blur-sm"
                style={{ color: getCriticColor(game.criticScore) }}
              >
                {game.criticScore}
              </span>
            )}
          </div>

          {/* Animated hover detail reveal */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#090A0C] via-[#090A0C]/75 to-transparent p-3.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="translate-y-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-1">
                {game.genres.slice(0, 2).map((genre) => (
                  <span
                    key={genre}
                    className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-[#E5E7EB]"
                  >
                    {genre}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#A1A7B3]">
                <span className="tabular-nums font-mono">{game.releaseYear || 'TBA'}</span>
                <span className="truncate font-mono text-[10px] uppercase tracking-wide text-[#9CA3AF]">
                  {game.platforms.slice(0, 3).join(' · ')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Clean editorial caption underneath */}
        <div className="mt-2.5 px-0.5">
          <h3 className="line-clamp-1 font-display text-[14px] font-medium tracking-[-0.01em] text-[#F2F3F5] transition-colors group-hover:text-[#D4A853]">
            {game.title}
          </h3>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-[#7E8594]">
            <span className="truncate">{game.developers[0] || game.genres[0]}</span>
            <span className="shrink-0 tabular-nums font-mono text-[11px]">
              {game.releaseStatus === 'upcoming'
                ? game.releaseYear || 'TBA'
                : game.releaseYear || '—'}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function GameCardSkeleton({ variant = 'portrait' }: { variant?: 'portrait' | 'landscape' }) {
  return (
    <div>
      <div
        className={cn(
          'skeleton rounded-xl border border-white/[0.06]',
          variant === 'landscape' ? 'aspect-[16/9]' : 'aspect-[2/3]'
        )}
      />
      <div className="skeleton mt-2.5 h-4 w-3/4 rounded" />
      <div className="skeleton mt-1.5 h-3 w-1/2 rounded" />
    </div>
  );
}
