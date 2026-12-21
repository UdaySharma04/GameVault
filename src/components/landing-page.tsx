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
  Database,
  Search,
  Layers,
  MessageSquare,
  Bookmark,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Minus,
  Compass,
  ShieldCheck,
  Heart,
} from 'lucide-react';
import type {
  CollectionEntry,
  Franchise,
  NormalizedGame,
  ReviewEntry,
  TaxonomyItem,
} from '@/lib/types';
import type { EnrichedTrendingItem } from '@/lib/db/trending';
import { BrandLogo } from '@/components/brand-logo';
import { GameImage } from '@/components/game-image';
import { GameCard } from '@/components/game-card';
import { GameCarousel } from '@/components/game-carousel';
import { DevFavSection, type DevFavCardData } from '@/components/dev-fav-carousel';
import { StarRating } from '@/components/star-rating';
import { EDITORIAL_EASE, RevealSection, SectionHeader } from '@/components/motion-primitives';
import { formatRelativeTime } from '@/lib/utils';

interface LandingPageProps {
  heroGames: NormalizedGame[];
  featuredGames: NormalizedGame[];
  trendingData: {
    periodLabel: string;
    generatedAt: string;
    items: EnrichedTrendingItem[];
  };
  devFavorites: DevFavCardData[];
  genres: TaxonomyItem[];
  franchises: Franchise[];
  totalGamesCount: number;
  upcomingGames: NormalizedGame[];
  recentGames: NormalizedGame[];
  community: {
    reviews: ReviewEntry[];
    collections: CollectionEntry[];
  };
}

const PILLARS = [
  {
    icon: Database,
    title: 'Comprehensive Database',
    description:
      'Verified metadata, high-resolution artwork, screenshots, trailers, and store links spanning PC, PlayStation 1–5, Xbox, and Nintendo.',
  },
  {
    icon: Search,
    title: 'Powerful Discovery',
    description:
      'Search instantly by title, developer, publisher, franchise, or platform with live external Steam/RAWG fallback beyond the core archive.',
  },
  {
    icon: Layers,
    title: 'Detailed Game & Franchise Info',
    description:
      'Clean information hierarchy separating critic and community scores, plus connected timelines for sequels, prequels, remakes, and expansions.',
  },
  {
    icon: MessageSquare,
    title: 'Community Reviews & Ratings',
    description:
      'Half-star ratings, spoiler-masked critiques, helpful likes, content reporting, and public themed lists curated by fellow players.',
  },
  {
    icon: Bookmark,
    title: 'Personal Gaming Library',
    description:
      'Track Want to Play, Currently Playing, Completed, On Hold, and Dropped games with completion dates, hours played, private notes, and stats.',
  },
];

const CURATED_GENRE_SHOWCASE = [
  { name: 'RPG', slug: 'rpg', fallbackMatch: 'rpg', copy: 'World-shaping choices & deep builds' },
  { name: 'Action', slug: 'action', fallbackMatch: 'action', copy: 'Precision combat & spectacle' },
  { name: 'Adventure', slug: 'adventure', fallbackMatch: 'adventure', copy: 'Discovery & narrative journeys' },
  { name: 'Racing', slug: 'racing', fallbackMatch: 'racing', copy: 'Open festivals & motorsport sim' },
  { name: 'Horror', slug: 'horror', fallbackMatch: 'horror', copy: 'Psychological & survival dread' },
  { name: 'Strategy', slug: 'strategy', fallbackMatch: 'strategy', copy: 'Grand empires & tactical mastery' },
  { name: 'Simulation', slug: 'simulation', fallbackMatch: 'simulation', copy: 'Living systems & endless craft' },
  { name: 'Indie', slug: 'indie', fallbackMatch: 'indie', copy: 'Bold independent artistic voices' },
];

export function LandingPage({
  heroGames,
  featuredGames,
  trendingData,
  devFavorites,
  genres,
  franchises,
  totalGamesCount,
  upcomingGames,
  recentGames,
  community,
}: LandingPageProps) {
  const [heroIdx, setHeroIdx] = useState(0);
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '20%']);
  const textOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.1]);

  useEffect(() => {
    if (heroGames.length <= 1) return;
    const t = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % heroGames.length);
    }, 7500);
    return () => clearInterval(t);
  }, [heroGames.length]);

  const activeHero = heroGames[heroIdx] || heroGames[0];

  const genreCards = CURATED_GENRE_SHOWCASE.map((item) => {
    const match = genres.find(
      (g) => g.slug === item.slug || g.name.toLowerCase().includes(item.fallbackMatch)
    );
    const fallbackHero =
      featuredGames.find(
        (g) =>
          g.genres.some((gn) => gn.toLowerCase().includes(item.fallbackMatch)) ||
          g.themes.some((th) => th.toLowerCase().includes(item.fallbackMatch))
      ) || featuredGames[0];
    return {
      ...item,
      count: match?.count || 0,
      heroImageUrl: match?.heroImageUrl || fallbackHero?.artwork.hero || '',
      coverImageUrl: match?.coverImageUrl || fallbackHero?.artwork.cover || '',
      href:
        item.slug === 'horror'
          ? '/discover?q=horror'
          : `/discover?genre=${encodeURIComponent(match?.slug || item.slug)}`,
    };
  });

  return (
    <div className="bg-[#090A0C]">
      {/* 1. CINEMATIC HERO SECTION */}
      <section
        ref={heroRef}
        className="relative flex min-h-[96vh] w-full flex-col items-center justify-center overflow-hidden bg-[#090A0C] px-4 pt-24 pb-20 text-center sm:px-6 lg:px-8"
      >
        <motion.div style={{ y: bgY }} className="pointer-events-none absolute inset-0">
          <AnimatePresence mode="sync">
            {activeHero && (
              <motion.div
                key={activeHero.slug}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.1, ease: EDITORIAL_EASE }}
                className="absolute inset-0"
              >
                <div className="animate-hero-drift h-full w-full">
                  <GameImage
                    src={activeHero.artwork.hero}
                    fallbackSrc={activeHero.artwork.header}
                    alt={activeHero.title}
                    priority
                    imgClassName="object-cover object-center opacity-55"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-b from-[#090A0C]/80 via-[#090A0C]/45 to-[#090A0C]" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 65% 50% at 50% 45%, rgba(9,10,12,0.15) 0%, rgba(9,10,12,0.82) 100%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-40"
            style={{
              background:
                'radial-gradient(ellipse 55% 40% at 50% 25%, rgba(212,168,83,0.16), transparent 70%)',
            }}
          />
        </motion.div>

        <motion.div
          style={{ opacity: textOpacity }}
          className="relative z-10 mx-auto flex max-w-4xl flex-col items-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EDITORIAL_EASE }}
            className="mb-7"
          >
            <BrandLogo href="" size="lg" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.08, ease: EDITORIAL_EASE }}
            className="font-display text-5xl font-semibold leading-[1.02] tracking-[-0.04em] text-[#F5F6F8] sm:text-7xl lg:text-[84px]"
          >
            Every Game.{' '}
            <span className="bg-gradient-to-r from-[#F5E0B0] via-[#D4A853] to-[#C28D38] bg-clip-text text-transparent">
              One Universe.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.16, ease: EDITORIAL_EASE }}
            className="mt-6 max-w-2xl text-base leading-relaxed text-[#C2C7D0] sm:text-lg"
          >
            Discover the worlds you love. Explore {totalGamesCount}+ verified games across every generation, uncover legendary franchises, and build your ultimate gaming collection.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.24, ease: EDITORIAL_EASE }}
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <Link
              href="/discover"
              className="group inline-flex items-center gap-2.5 rounded-xl bg-[#D4A853] px-8 py-4 text-sm font-semibold text-[#090A0C] shadow-[0_12px_40px_-10px_rgba(212,168,83,0.55)] transition-all hover:bg-[#E2BA6A] sm:text-[15px]"
            >
              Explore Games
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </motion.div>

          <div className="mt-14 flex flex-col items-center gap-3">
            <div className="flex items-center gap-2">
              {heroGames.map((g, i) => (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => setHeroIdx(i)}
                  aria-label={`Show ${g.title}`}
                  className={`h-1 rounded-full transition-all duration-500 ${
                    i === heroIdx ? 'w-10 bg-[#D4A853]' : 'w-4 bg-white/25 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
            {activeHero && (
              <Link
                href={`/games/${activeHero.slug}`}
                className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9CA3AF] transition-colors hover:text-[#D4A853]"
              >
                Now Showing: {activeHero.title} →
              </Link>
            )}
          </div>
        </motion.div>
      </section>

      <div className="mx-auto max-w-[1440px] space-y-24 px-4 py-16 sm:space-y-28 sm:px-6 sm:py-20 lg:px-8">
        {/* 2. TRENDING GAMES (Algorithmic Weekly Trending — separate from Dev Fav) */}
        <RevealSection>
          <SectionHeader
            eyebrow={`Weekly Trending · ${trendingData.periodLabel}`}
            title="Trending Games"
            description={`Ranked by our transparent weighted algorithm across release momentum, ratings, library activity, and views. Updated ${formatRelativeTime(trendingData.generatedAt)}.`}
            action={
              <Link
                href="/discover?sort=popularity"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A7B3] transition-colors hover:text-[#D4A853]"
              >
                Full rankings <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {trendingData.items.slice(0, 6).map((item) => (
              <Link
                key={item.gameSlug}
                href={`/games/${item.gameSlug}`}
                className="surface-card group flex items-center gap-4 rounded-2xl p-3.5 transition-all hover:border-[#D4A853]/40"
              >
                <div className="flex w-9 shrink-0 flex-col items-center justify-center">
                  <span className="tabular-nums font-display text-2xl font-semibold text-[#F2F3F5]">
                    {String(item.rank).padStart(2, '0')}
                  </span>
                  {item.status === 'new' && (
                    <span className="inline-flex items-center gap-0.5 font-mono text-[9px] uppercase text-[#D4A853]">
                      <Sparkles className="h-2.5 w-2.5" /> New
                    </span>
                  )}
                  {item.status === 'rising' && (
                    <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[#6AB08A]">
                      <TrendingUp className="h-3 w-3" />+{item.rankDelta}
                    </span>
                  )}
                  {item.status === 'falling' && (
                    <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[#C96A6A]">
                      <TrendingDown className="h-3 w-3" />
                      {item.rankDelta}
                    </span>
                  )}
                  {item.status === 'steady' && (
                    <span className="inline-flex items-center text-[#6C7280]">
                      <Minus className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-[#1A1D24]">
                  <GameImage src={item.game.artwork.cover} alt={item.game.title} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-display text-sm font-semibold text-[#F2F3F5] transition-colors group-hover:text-[#D4A853]">
                    {item.game.title}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-[#8C93A1]">
                    {item.game.genres.slice(0, 2).join(' · ')} · {item.game.releaseYear || 'TBA'}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px] text-[#9CA3AF]">
                    <span className="text-[#D4A853]">Score {item.trendScore}</span>
                    {item.game.criticScore && <span>· Critic {item.game.criticScore}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </RevealSection>

        {/* 3. NEW RELEASES */}
        <RevealSection>
          <SectionHeader
            eyebrow="Fresh Launches"
            title="New Releases"
            description="The latest verified launches now playable across PC and console generations."
            action={
              <Link
                href="/discover?sort=release_desc&status=released"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A7B3] transition-colors hover:text-[#D4A853]"
              >
                Browse latest <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <GameCarousel>
            {recentGames.map((game, i) => (
              <div
                key={game.slug}
                className="w-[165px] shrink-0 snap-start sm:w-[195px] lg:w-[212px]"
              >
                <GameCard game={game} index={i} priority={i < 5} />
              </div>
            ))}
          </GameCarousel>
        </RevealSection>

        {/* 4. WEBSITE'S DEV FAV (16 curated developer favourites — strictly separate from trending) */}
        <RevealSection>
          <DevFavSection items={devFavorites} />
        </RevealSection>

        {/* 5. POPULAR FRANCHISES */}
        <RevealSection>
          <SectionHeader
            eyebrow="Legendary Sagas"
            title="Popular Franchises"
            description="Follow chronological timelines connecting sequels, prequels, expansions, and remakes."
            action={
              <Link
                href="/franchises"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A7B3] transition-colors hover:text-[#D4A853]"
              >
                All franchises <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <GameCarousel>
            {franchises.slice(0, 12).map((f) => (
              <Link
                key={f.slug}
                href={`/franchises/${f.slug}`}
                className="surface-card group w-[280px] shrink-0 snap-start overflow-hidden rounded-2xl transition-all hover:border-white/25 sm:w-[320px]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <GameImage
                    src={f.heroImageUrl}
                    fallbackSrc={f.coverImageUrl}
                    alt={f.name}
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#12151A] via-transparent to-transparent" />
                  <span className="absolute top-3 right-3 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] text-[#D4A853] backdrop-blur-sm">
                    {f.gameCount} {f.gameCount === 1 ? 'title' : 'titles'}
                  </span>
                </div>
                <div className="p-4 pt-2">
                  <h3 className="font-display text-lg font-semibold text-[#F2F3F5] group-hover:text-[#D4A853]">
                    {f.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#9CA3AF]">{f.description}</p>
                </div>
              </Link>
            ))}
          </GameCarousel>
        </RevealSection>

        {/* 6. EXPLORE BY GENRE */}
        <RevealSection>
          <SectionHeader
            eyebrow="Browse by Craft"
            title="Explore by Genre"
            description="Jump straight into RPG, Action, Adventure, Racing, Horror, Strategy, Simulation, and Indie worlds."
            action={
              <Link
                href="/genres"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A7B3] transition-colors hover:text-[#D4A853]"
              >
                All genres <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {genreCards.map((g) => (
              <Link
                key={g.slug}
                href={g.href}
                className="group relative flex h-44 flex-col justify-end overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12151A] p-5 transition-all duration-300 hover:border-white/25"
              >
                <GameImage
                  src={g.heroImageUrl}
                  fallbackSrc={g.coverImageUrl}
                  alt={g.name}
                  className="absolute inset-0"
                  imgClassName="opacity-50 transition-all duration-700 group-hover:scale-105 group-hover:opacity-70"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/65 to-transparent" />
                <div className="relative z-10 flex items-end justify-between gap-2">
                  <div>
                    {g.count > 0 && (
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4A853]">
                        {g.count} titles
                      </span>
                    )}
                    <h3 className="mt-0.5 font-display text-xl font-semibold text-[#F2F3F5]">
                      {g.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#B5BBC6]">{g.copy}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#D4A853] transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </RevealSection>

        {/* 7. UPCOMING RELEASES */}
        <RevealSection>
          <SectionHeader
            eyebrow="On the Horizon"
            title="Upcoming Releases"
            description="Confirmed upcoming launches with verified release windows and platform details."
            action={
              <Link
                href="/discover?status=upcoming"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A7B3] transition-colors hover:text-[#D4A853]"
              >
                Full calendar <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <GameCarousel>
            {upcomingGames.map((game, i) => (
              <div
                key={game.slug}
                className="w-[260px] shrink-0 snap-start sm:w-[300px] lg:w-[320px]"
              >
                <GameCard game={game} index={i} variant="landscape" showReleaseBadge />
              </div>
            ))}
          </GameCarousel>
        </RevealSection>

        {/* 8. COMMUNITY ACTIVITY */}
        <RevealSection>
          <SectionHeader
            eyebrow="Player Voices"
            title="Community Activity"
            description="Recent critical verdicts, player reviews, and hand-curated collections from GameVault members."
            action={
              <Link
                href="/community"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A7B3] transition-colors hover:text-[#D4A853]"
              >
                Explore community <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              {community.reviews.slice(0, 3).map((review) => (
                <article
                  key={review.id}
                  className="surface-card flex gap-4 rounded-2xl p-4 transition-colors hover:border-white/15 sm:p-5"
                >
                  <Link
                    href={`/games/${review.gameSlug}`}
                    className="hidden h-28 w-[76px] shrink-0 overflow-hidden rounded-lg bg-[#1A1D24] sm:block"
                  >
                    <GameImage src={review.gameCover} alt={review.gameTitle} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D4A853]/18 font-mono text-[10px] font-semibold text-[#D4A853]">
                          {review.displayName.slice(0, 1)}
                        </span>
                        <Link
                          href={`/profile/${review.username}`}
                          className="text-xs font-medium text-[#E5E7EB] hover:text-[#D4A853]"
                        >
                          {review.displayName}
                        </Link>
                        {review.isCritic && (
                          <span className="rounded bg-[#D4A853]/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#D4A853]">
                            Critic
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-[#6C7280]">
                        {formatRelativeTime(review.createdAt)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/games/${review.gameSlug}`}
                        className="font-display text-sm font-semibold text-[#F2F3F5] hover:text-[#D4A853]"
                      >
                        {review.gameTitle}
                      </Link>
                      {review.rating && <StarRating value={review.rating} size="sm" readonly />}
                    </div>

                    <h4 className="mt-1.5 text-sm font-medium text-[#E5E7EB]">{review.title}</h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#9CA3AF]">
                      {review.body}
                    </p>

                    <div className="mt-3 flex items-center gap-4 text-xs text-[#6C7280]">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5" />
                        {review.likesCount}
                      </span>
                      <Link
                        href={`/games/${review.gameSlug}#reviews`}
                        className="inline-flex items-center gap-1 hover:text-[#D4A853]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Read on game page
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="space-y-4 lg:col-span-5">
              {community.collections.slice(0, 3).map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.id}`}
                  className="surface-card group block rounded-2xl p-5 transition-colors hover:border-white/20"
                >
                  <div className="mb-3 grid grid-cols-4 gap-1.5">
                    {col.items.slice(0, 4).map((item) => (
                      <div
                        key={item.gameSlug}
                        className="aspect-[2/3] overflow-hidden rounded-md bg-[#1A1D24]"
                      >
                        <GameImage src={item.gameCover} alt={item.gameTitle || item.gameSlug} />
                      </div>
                    ))}
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#F2F3F5] transition-colors group-hover:text-[#D4A853]">
                    {col.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#9CA3AF]">
                    {col.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-[#6C7280]">
                    <span>
                      Curated by <span className="text-[#C8CDD6]">{col.displayName}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Heart className="h-3 w-3 text-[#C96A6A]" />
                      {col.likesCount}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </RevealSection>

        {/* WHY GAMEVAULT */}
        <RevealSection className="scroll-mt-24" delay={0.05}>
          <div id="why-gamevault">
            <SectionHeader
              eyebrow="Built for Players"
              title="Why GameVault?"
              description="Everything you need to research, celebrate, and organize your life in video games — without the clutter."
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="surface-card flex flex-col rounded-2xl p-5 transition-colors hover:border-[#D4A853]/35"
                  >
                    <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4A853]/30 bg-[#D4A853]/10 text-[#D4A853]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="font-display text-base font-semibold text-[#F2F3F5]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </RevealSection>

        {/* FINAL CINEMATIC CTA */}
        <RevealSection>
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111317] px-6 py-16 text-center sm:px-12 sm:py-24">
            {featuredGames[1] && (
              <div className="pointer-events-none absolute inset-0">
                <GameImage
                  src={featuredGames[1].artwork.hero}
                  fallbackSrc={featuredGames[1].artwork.header}
                  alt="Explore GameVault"
                  imgClassName="opacity-25 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/75 to-[#090A0C]/85" />
              </div>
            )}
            <div className="relative z-10 mx-auto max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#D4A853]/30 bg-[#D4A853]/10 px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4A853]">
                <Compass className="h-3.5 w-3.5" />
                Start Your Vault
              </div>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[#F5F6F8] sm:text-5xl">
                Ready to explore the complete archive?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#B5BBC6] sm:text-base">
                Browse verified ratings, build custom collections, track every hour played, and never lose track of a masterpiece again.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/discover"
                  className="group inline-flex items-center gap-2 rounded-xl bg-[#D4A853] px-7 py-3.5 text-sm font-semibold text-[#090A0C] transition-colors hover:bg-[#E2BA6A]"
                >
                  Explore Games
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-6 py-3.5 text-sm font-medium text-[#F2F3F5] backdrop-blur-sm transition-colors hover:border-white/30"
                >
                  <ShieldCheck className="h-4 w-4 text-[#D4A853]" />
                  Create Free Account
                </Link>
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </div>
  );
}
