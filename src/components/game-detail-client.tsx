'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Star,
  ExternalLink,
  Clock,
  Calendar,
  Globe,
  Layers,
  Play,
  X,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  FolderPlus,
  Heart,
  Trash2,
  ShieldAlert,
  Loader2,
  Check,
  ShoppingBag,
  Users,
  Eye,
} from 'lucide-react';
import type {
  CollectionEntry,
  LibraryEntry,
  LibraryStatus,
  NormalizedGame,
  ReviewEntry,
  VerdictSummary,
} from '@/lib/types';
import {
  LIBRARY_STATUS_META,
  PERSPECTIVE_LABELS,
  RELATIONSHIP_LABELS,
} from '@/lib/types';
import { GameImage } from '@/components/game-image';
import { UserAvatar } from '@/components/user-avatar';
import { GameCard } from '@/components/game-card';
import { GameCarousel } from '@/components/game-carousel';
import { StarRating } from '@/components/star-rating';
import {
  buildPlayableVideos,
  VideoPlayerModal,
} from '@/components/video-player-modal';
import { VibeChart } from '@/components/vibe-chart';
import { GameVerdictMeter } from '@/components/game-verdict-meter';
import { useAuth, useToast } from '@/components/providers';
import { EDITORIAL_EASE } from '@/components/motion-primitives';
import { formatRelativeTime, getCriticColor, safeExternalUrl } from '@/lib/utils';

interface GameDetailClientProps {
  game: NormalizedGame;
  related: NormalizedGame[];
  initialReviews: ReviewEntry[];
  initialLibraryEntry: LibraryEntry | null;
  initialUserRating: number | null;
  initialVerdictSummary: VerdictSummary;
  initialCollections: CollectionEntry[];
}

export function GameDetailClient({
  game,
  related,
  initialReviews,
  initialLibraryEntry,
  initialUserRating,
  initialVerdictSummary,
  initialCollections,
}: GameDetailClientProps) {
  const router = useRouter();
  const { user, openAuthModal } = useAuth();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'overview' | 'media' | 'lineage' | 'reviews'>('overview');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeVideoIndex, setActiveVideoIndex] = useState<number | null>(null);
  const playableVideos = buildPlayableVideos(game.videos);

  const [libraryEntry, setLibraryEntry] = useState<LibraryEntry | null>(initialLibraryEntry);
  const [userRating, setUserRating] = useState<number | null>(initialUserRating);
  const [notes, setNotes] = useState(initialLibraryEntry?.personalNotes || '');
  const [hours, setHours] = useState(String(initialLibraryEntry?.hoursPlayed ?? ''));
  const [savingLibrary, setSavingLibrary] = useState(false);

  const [collections, setCollections] = useState<CollectionEntry[]>(initialCollections);
  const [collectionMenuOpen, setCollectionMenuOpen] = useState(false);

  const [reviews, setReviews] = useState<ReviewEntry[]>(initialReviews);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewRating, setReviewRating] = useState<number>(initialUserRating || 4.5);
  const [reviewSpoilers, setReviewSpoilers] = useState(false);
  const [publishingReview, setPublishingReview] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<string>>(new Set());

  const requireAuth = () => {
    if (!user) {
      openAuthModal('login');
      toast('Sign in to save games, rate, and publish reviews.', 'info');
      return false;
    }
    return true;
  };

  const handleSetStatus = async (status: LibraryStatus) => {
    if (!requireAuth()) return;
    setSavingLibrary(true);
    try {
      const res = await fetch('/api/library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameSlug: game.slug,
          status,
          personalNotes: notes,
          hoursPlayed: hours ? Number(hours) : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not update library.', 'error');
        return;
      }
      setLibraryEntry(data.entry);
      toast(`Moved to "${LIBRARY_STATUS_META[status].label}".`, 'success');
    } finally {
      setSavingLibrary(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!requireAuth()) return;
    const status = libraryEntry?.status || 'want_to_play';
    setSavingLibrary(true);
    try {
      const res = await fetch('/api/library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameSlug: game.slug,
          status,
          personalNotes: notes,
          hoursPlayed: hours ? Number(hours) : 0,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setLibraryEntry(data.entry);
        toast('Personal notes and playtime saved.', 'success');
      }
    } finally {
      setSavingLibrary(false);
    }
  };

  const handleRemoveFromLibrary = async () => {
    if (!requireAuth()) return;
    const res = await fetch(`/api/library?gameSlug=${encodeURIComponent(game.slug)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setLibraryEntry(null);
      setNotes('');
      setHours('');
      toast('Removed from your library.', 'info');
    }
  };

  const handleRate = async (score: number) => {
    if (!requireAuth()) return;
    setUserRating(score);
    setReviewRating(score);
    const res = await fetch('/api/ratings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameSlug: game.slug, score }),
    });
    if (res.ok) {
      toast(`Rated ${game.title} ${score.toFixed(1)} / 5.0.`, 'success');
      router.refresh();
    }
  };

  const handleAddToCollection = async (colId: string, colTitle: string) => {
    if (!requireAuth()) return;
    const res = await fetch(`/api/collections/${colId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameSlug: game.slug }),
    });
    const data = await res.json();
    if (res.ok) {
      setCollections((prev) =>
        prev.map((c) => (c.id === colId ? { ...c, items: data.collection.items } : c))
      );
      toast(
        data.duplicate ? `Already in "${colTitle}".` : `Added to "${colTitle}".`,
        data.duplicate ? 'info' : 'success'
      );
      setCollectionMenuOpen(false);
    }
  };

  const handlePublishReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    setPublishingReview(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameSlug: game.slug,
          title: reviewTitle,
          body: reviewBody,
          rating: reviewRating,
          containsSpoilers: reviewSpoilers,
          platformPlayed: game.platforms[0] || 'PC',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not publish review.', 'error');
        return;
      }
      setReviews((prev) => [data.review, ...prev.filter((r) => r.id !== data.review.id)]);
      setUserRating(reviewRating);
      setReviewTitle('');
      setReviewBody('');
      toast('Review published to GameVault.', 'success');
      router.refresh();
    } finally {
      setPublishingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!requireAuth()) return;
    const res = await fetch(`/api/reviews/${reviewId}`, { method: 'DELETE' });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      toast('Review deleted.', 'info');
      router.refresh();
    }
  };

  const handleReportReview = async (reviewId: string) => {
    if (!requireAuth()) return;
    const reason = window.prompt('Why are you reporting this review? (e.g. spam, harassment, spoilers)');
    if (!reason || reason.trim().length < 4) return;
    const res = await fetch(`/api/reviews/${reviewId}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) {
      toast('Report submitted for moderation review.', 'success');
    }
  };

  const handleLikeReview = async (reviewId: string) => {
    if (!requireAuth()) return;
    const res = await fetch(`/api/reviews/${reviewId}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId ? { ...r, likedByMe: data.liked, likesCount: data.likesCount } : r
        )
      );
    }
  };

  const safeWebsite = safeExternalUrl(game.officialWebsite);

  return (
    <div className="bg-[#090A0C]">
      {/* Cinematic Hero Backdrop */}
      <section className="relative min-h-[56vh] w-full overflow-hidden pt-24 pb-12 sm:min-h-[62vh] sm:pt-32">
        <motion.div
          initial={{ scale: 1.05, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: EDITORIAL_EASE }}
          className="pointer-events-none absolute inset-0"
        >
          <GameImage
            src={game.artwork.hero}
            fallbackSrc={game.artwork.header}
            alt={game.title}
            priority
            imgClassName="object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/65 to-[#090A0C]/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090A0C]/90 via-[#090A0C]/50 to-transparent" />
        </motion.div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-end">
            {/* High-Res Cover Poster */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
              className={`w-40 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#12151A] shadow-2xl shadow-black/80 sm:w-52 lg:w-60 ${
                game.artwork.hasPortraitCover ? 'aspect-[2/3]' : 'aspect-[16/9] md:w-72'
              }`}
            >
              <GameImage
                src={game.artwork.cover}
                fallbackSrc={game.artwork.header}
                alt={game.title}
                priority
              />
            </motion.div>

            {/* Title & Primary Info */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: EDITORIAL_EASE }}
              className="min-w-0 flex-1"
            >
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] ${
                    game.releaseStatus === 'upcoming'
                      ? 'border-[#D4A853]/40 bg-[#D4A853]/15 text-[#D4A853]'
                      : 'border-[#6AB08A]/40 bg-[#6AB08A]/12 text-[#6AB08A]'
                  }`}
                >
                  {game.releaseStatus === 'upcoming' ? 'Upcoming' : 'Released'}
                </span>
                {game.franchiseSlug && game.franchiseName && (
                  <Link
                    href={`/franchises/${game.franchiseSlug}`}
                    className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-[#E5E7EB] transition-colors hover:border-[#D4A853]/50 hover:text-[#D4A853]"
                  >
                    <Layers className="h-3 w-3 text-[#D4A853]" />
                    {game.franchiseName}
                  </Link>
                )}
                {game.ageRating && (
                  <span className="rounded border border-white/15 bg-black/45 px-2 py-0.5 font-mono text-[10px] text-[#D1D5DB]">
                    {game.ageRating}
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#F5F6F8] sm:text-5xl lg:text-[54px]">
                {game.title}
              </h1>

              {game.alternativeTitles.length > 0 && (
                <p className="mt-1.5 text-xs text-[#9CA3AF]">
                  Also known as: {game.alternativeTitles.join(' · ')}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#C8CDD6]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#D4A853]" />
                  {game.releaseDateDisplay}
                </span>
                {game.developers.length > 0 && (
                  <span>
                    <span className="text-[#7E8594]">by </span>
                    <Link
                      href={`/discover?developer=${encodeURIComponent(game.developers[0])}`}
                      className="font-medium text-[#F2F3F5] hover:text-[#D4A853]"
                    >
                      {game.developers.join(', ')}
                    </Link>
                  </span>
                )}
                {game.estimatedHoursMain && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#8C93A1]" />
                    ~{game.estimatedHoursMain}h main
                  </span>
                )}
              </div>

              {/* Clearly Distinguished Critic & Community Ratings */}
              <div className="mt-6 flex flex-wrap items-stretch gap-3">
                <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4A853]/15">
                    <Star className="h-5 w-5 fill-[#D4A853] text-[#D4A853]" />
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="tabular-nums font-display text-xl font-semibold text-[#F2F3F5]">
                        {game.communityRating.toFixed(1)}
                      </span>
                      <span className="font-mono text-xs text-[#6C7280]">/ 5.0</span>
                    </div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8C93A1]">
                      Community · {game.communityRatingCount.toLocaleString()}
                    </p>
                  </div>
                </div>

                {game.criticScore && (
                  <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-2.5">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-lg font-mono text-base font-bold"
                      style={{
                        color: getCriticColor(game.criticScore),
                        backgroundColor: 'rgba(255,255,255,0.06)',
                      }}
                    >
                      {game.criticScore}
                    </div>
                    <div>
                      <p className="font-display text-sm font-semibold text-[#F2F3F5]">
                        {game.criticScore >= 90
                          ? 'Universal Acclaim'
                          : game.criticScore >= 80
                            ? 'Generally Favorable'
                            : 'Mixed or Average'}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8C93A1]">
                        Critic · {game.criticSource || 'Metacritic'}
                      </p>
                    </div>
                  </div>
                )}

                <div className="glass-panel flex flex-col justify-center rounded-xl px-4 py-2">
                  <span className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8C93A1]">
                    Your Rating
                  </span>
                  <StarRating value={userRating} onChange={handleRate} size="md" showValue />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Main Content Layout */}
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
        {/* Section Tabs */}
        <div className="mb-8 flex items-center gap-1 overflow-x-auto border-b border-white/8 pb-px">
          {(
            [
              { id: 'overview', label: 'Overview' },
              {
                id: 'media',
                label: `Media (${game.screenshots.length + playableVideos.length})`,
              },
              {
                id: 'lineage',
                label: `Lineage (${game.relationships.length})`,
              },
              { id: 'reviews', label: `Reviews (${reviews.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative shrink-0 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id ? 'text-[#F2F3F5]' : 'text-[#8C93A1] hover:text-[#E5E7EB]'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.span
                  layoutId="detail-tab-underline"
                  className="absolute inset-x-2 bottom-0 h-[2px] bg-[#D4A853]"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Primary Column */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-10"
                >
                  <div>
                    <h2 className="mb-3 font-display text-xl font-semibold text-[#F2F3F5]">
                      About {game.title}
                    </h2>
                    <p className="mb-4 text-[15px] leading-relaxed text-[#E5E7EB]">
                      {game.shortDescription}
                    </p>
                    <div className="space-y-3 text-sm leading-relaxed text-[#A1A7B3]">
                      {game.description
                        .split(/\n{2,}/)
                        .filter(Boolean)
                        .slice(0, 6)
                        .map((para, idx) => (
                          <p key={idx}>{para}</p>
                        ))}
                    </div>
                  </div>

                  {/* Vibe Chart & Game Verdict Meter */}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <VibeChart game={game} similarGames={related} />
                    <GameVerdictMeter
                      gameSlug={game.slug}
                      gameTitle={game.title}
                      initialSummary={initialVerdictSummary}
                    />
                  </div>

                  {/* Quick Media Strip */}
                  {game.screenshots.length > 0 && (
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="font-display text-lg font-semibold text-[#F2F3F5]">
                          Screenshots
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('media')}
                          className="text-xs font-medium text-[#D4A853] hover:underline"
                        >
                          View all {game.screenshots.length} →
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {game.screenshots.slice(0, 6).map((shot, idx) => (
                          <button
                            key={shot.url}
                            type="button"
                            onClick={() => setLightboxIndex(idx)}
                            className="group relative aspect-[16/9] overflow-hidden rounded-xl border border-white/8 bg-[#12151A]"
                          >
                            <GameImage
                              src={shot.thumbnailUrl}
                              fallbackSrc={shot.url}
                              alt={`${game.title} screenshot ${idx + 1}`}
                              imgClassName="transition-transform duration-500 group-hover:scale-105"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Inline Franchise Connections */}
                  {game.relationships.length > 0 && (
                    <div>
                      <h3 className="mb-3 font-display text-lg font-semibold text-[#F2F3F5]">
                        Sequels, Prequels & Expansions
                      </h3>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {game.relationships.map((rel) => (
                          <Link
                            key={`${rel.targetSlug}-${rel.relationship}`}
                            href={`/games/${rel.targetSlug}`}
                            className="surface-card group flex items-center gap-3.5 rounded-xl p-3 transition-colors hover:border-[#D4A853]/40"
                          >
                            <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-[#1A1D24]">
                              <GameImage src={rel.targetCover} alt={rel.targetTitle} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D4A853]">
                                {RELATIONSHIP_LABELS[rel.relationship]}
                              </span>
                              <p className="truncate font-display text-sm font-semibold text-[#F2F3F5] group-hover:text-[#D4A853]">
                                {rel.targetTitle}
                              </p>
                              <p className="font-mono text-[11px] text-[#6C7280]">
                                {rel.targetYear || 'TBA'}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'media' && (
                <motion.div
                  key="media"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-10"
                >
                  {playableVideos.length > 0 && (
                    <div>
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <h2 className="font-display text-xl font-semibold text-[#F2F3F5]">
                          Trailers & Clips
                        </h2>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6C7280]">
                          {playableVideos.length}{' '}
                          {playableVideos.length === 1 ? 'Video' : 'Videos'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {playableVideos.map(({ video: v, source }, idx) => (
                          <button
                            key={`${v.title}-${idx}`}
                            type="button"
                            onClick={() => setActiveVideoIndex(idx)}
                            aria-label={`Play ${v.title}`}
                            className="group relative aspect-[16/9] overflow-hidden rounded-xl border border-white/10 bg-[#12151A] text-left transition-all duration-300 hover:border-[#D4A853]/50 hover:shadow-[0_12px_32px_rgba(0,0,0,0.5)] focus:outline-none focus:ring-2 focus:ring-[#D4A853]/60"
                          >
                            <GameImage
                              src={v.thumbnailUrl}
                              fallbackSrc={game.artwork.hero}
                              alt={v.title}
                              imgClassName="opacity-85 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition-colors group-hover:bg-black/20">
                              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D4A853] text-[#090A0C] shadow-lg shadow-black/50 transition-transform duration-300 group-hover:scale-110">
                                <Play className="ml-0.5 h-5 w-5 fill-current" />
                              </span>
                            </div>
                            <span className="absolute right-2.5 top-2.5 rounded-md border border-white/15 bg-black/65 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#E5E7EB] backdrop-blur-sm">
                              {source.kind === 'youtube'
                                ? 'YouTube'
                                : source.kind === 'hls'
                                  ? 'HD Stream'
                                  : 'Video'}
                            </span>
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/92 via-black/55 to-transparent p-3">
                              <p className="truncate text-xs font-medium text-[#F2F3F5] group-hover:text-[#D4A853] transition-colors">
                                {v.title}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <h2 className="mb-4 font-display text-xl font-semibold text-[#F2F3F5]">
                      High-Resolution Gallery
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {game.screenshots.map((shot, idx) => (
                        <button
                          key={shot.url}
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className="group relative aspect-[16/9] overflow-hidden rounded-xl border border-white/8 bg-[#12151A]"
                        >
                          <GameImage
                            src={shot.url}
                            fallbackSrc={shot.thumbnailUrl}
                            alt={`${game.title} screenshot ${idx + 1}`}
                            imgClassName="transition-transform duration-500 group-hover:scale-105"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'lineage' && (
                <motion.div
                  key="lineage"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}
                >
                  <h2 className="mb-4 font-display text-xl font-semibold text-[#F2F3F5]">
                    Franchise & Game Lineage
                  </h2>
                  {game.relationships.length === 0 ? (
                    <div className="surface-card rounded-2xl p-10 text-center text-sm text-[#8C93A1]">
                      No direct sequels, prequels, or expansions indexed yet for this standalone title.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {game.relationships.map((rel) => (
                        <Link
                          key={`${rel.targetSlug}-${rel.relationship}`}
                          href={`/games/${rel.targetSlug}`}
                          className="surface-card group flex items-center gap-4 rounded-2xl p-4 transition-colors hover:border-[#D4A853]/40"
                        >
                          <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-[#1A1D24]">
                            <GameImage src={rel.targetCover} alt={rel.targetTitle} />
                          </div>
                          <div>
                            <span className="rounded bg-[#D4A853]/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#D4A853]">
                              {RELATIONSHIP_LABELS[rel.relationship]}
                            </span>
                            <h3 className="mt-2 font-display text-base font-semibold text-[#F2F3F5] group-hover:text-[#D4A853]">
                              {rel.targetTitle}
                            </h3>
                            <p className="font-mono text-xs text-[#6C7280]">
                              {rel.targetYear || 'TBA'}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'reviews' && (
                <motion.div
                  id="reviews"
                  key="reviews"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-8"
                >
                  {/* Review Composer */}
                  <form
                    onSubmit={handlePublishReview}
                    className="surface-card space-y-4 rounded-2xl p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-lg font-semibold text-[#F2F3F5]">
                        Write a Review
                      </h2>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#8C93A1]">Score:</span>
                        <StarRating value={reviewRating} onChange={setReviewRating} showValue />
                      </div>
                    </div>
                    <input
                      type="text"
                      required
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="Headline summary of your thoughts..."
                      className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-4 py-2.5 text-sm text-[#F2F3F5] placeholder:text-[#6C7280] focus:border-[#D4A853] focus:outline-none"
                    />
                    <textarea
                      required
                      rows={4}
                      value={reviewBody}
                      onChange={(e) => setReviewBody(e.target.value)}
                      placeholder="Share your critique on gameplay, atmosphere, writing, and pacing..."
                      className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-4 py-3 text-sm text-[#F2F3F5] placeholder:text-[#6C7280] focus:border-[#D4A853] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#A1A7B3]">
                        <input
                          type="checkbox"
                          checked={reviewSpoilers}
                          onChange={(e) => setReviewSpoilers(e.target.checked)}
                          className="accent-[#D4A853]"
                        />
                        Contains plot spoilers
                      </label>
                      <button
                        type="submit"
                        disabled={publishingReview}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#D4A853] px-5 py-2.5 text-sm font-semibold text-[#090A0C] transition-colors hover:bg-[#E0B96A] disabled:opacity-60"
                      >
                        {publishingReview && <Loader2 className="h-4 w-4 animate-spin" />}
                        Publish Review
                      </button>
                    </div>
                  </form>

                  {/* Review Feed */}
                  <div className="space-y-4">
                    {reviews.length === 0 ? (
                      <p className="surface-card rounded-2xl p-8 text-center text-sm text-[#8C93A1]">
                        No community reviews yet — be the first to share your verdict on {game.title}.
                      </p>
                    ) : (
                      reviews.map((rev) => {
                        const isHidden = rev.containsSpoilers && !revealedSpoilers.has(rev.id);
                        return (
                          <article key={rev.id} className="surface-card rounded-2xl p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <UserAvatar src={rev.avatarUrl} name={rev.displayName} size="sm" />
                                <Link
                                  href={`/profile/${rev.username}`}
                                  className="text-sm font-medium text-[#F2F3F5] hover:text-[#D4A853] transition-colors"
                                >
                                  {rev.displayName}
                                </Link>
                                {rev.isCritic && (
                                  <span className="rounded bg-[#D4A853]/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#D4A853]">
                                    Critic
                                  </span>
                                )}
                                {rev.rating && <StarRating value={rev.rating} size="sm" readonly />}
                              </div>
                              <span className="font-mono text-[11px] text-[#6C7280]">
                                {formatRelativeTime(rev.createdAt)}
                              </span>
                            </div>
                            <h3 className="mt-3 font-display text-base font-semibold text-[#F2F3F5]">
                              {rev.title}
                            </h3>
                            {isHidden ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedSpoilers((prev) => new Set(prev).add(rev.id))
                                }
                                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#D4A853]/30 bg-[#D4A853]/10 px-3 py-2 text-xs text-[#D4A853]"
                              >
                                <ShieldAlert className="h-4 w-4" />
                                Contains spoilers — click to reveal
                              </button>
                            ) : (
                              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#B5BBC6]">
                                {rev.body}
                              </p>
                            )}
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/6 pt-3">
                              <div className="flex items-center gap-4">
                                <button
                                  type="button"
                                  onClick={() => handleLikeReview(rev.id)}
                                  className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                                    rev.likedByMe
                                      ? 'text-[#C96A6A]'
                                      : 'text-[#8C93A1] hover:text-[#F2F3F5]'
                                  }`}
                                >
                                  <Heart className={`h-3.5 w-3.5 ${rev.likedByMe ? 'fill-current' : ''}`} />
                                  {rev.likesCount}
                                </button>
                                {rev.platformPlayed && (
                                  <span className="font-mono text-[11px] text-[#6C7280]">
                                    Played on {rev.platformPlayed}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 text-[11px]">
                                {user && (user.id === rev.userId || user.role === 'admin') ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteReview(rev.id)}
                                    className="text-[#8C93A1] hover:text-[#C96A6A]"
                                  >
                                    Delete
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleReportReview(rev.id)}
                                    className="text-[#6C7280] hover:text-[#D4A853]"
                                  >
                                    Report
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Sidebar: Library Controls + Structured Specs */}
          <aside className="space-y-6 lg:col-span-4">
            {/* Personal Library Panel */}
            <div
              id="library-actions"
              className="surface-card space-y-4 rounded-2xl p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.12em] text-[#E5E7EB]">
                  <Bookmark className="h-4 w-4 text-[#D4A853]" />
                  My Library
                </h2>
                {libraryEntry && (
                  <button
                    type="button"
                    onClick={handleRemoveFromLibrary}
                    className="inline-flex items-center gap-1 text-[11px] text-[#8C93A1] hover:text-[#C96A6A]"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(LIBRARY_STATUS_META) as LibraryStatus[]).map((status) => {
                  const meta = LIBRARY_STATUS_META[status];
                  const active = libraryEntry?.status === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      disabled={savingLibrary}
                      onClick={() => handleSetStatus(status)}
                      style={
                        active
                          ? { backgroundColor: meta.bg, borderColor: meta.color, color: meta.color }
                          : undefined
                      }
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                        active
                          ? ''
                          : 'border-white/8 bg-[#090A0C] text-[#A1A7B3] hover:border-white/20 hover:text-[#F2F3F5]'
                      } ${status === 'dropped' ? 'col-span-2' : ''}`}
                    >
                      <span>{meta.label}</span>
                      {active && <Check className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </div>

              {/* Playtime & Personal Notes */}
              <div className="space-y-3 border-t border-white/8 pt-4">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E8594]">
                    Hours Played
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder="e.g. 42.5"
                    className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3 py-2 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E8594]">
                    Personal Notes
                  </span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Private thoughts, build notes, replay plans..."
                    className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3 py-2 text-xs text-[#F2F3F5] placeholder:text-[#555C6B] focus:border-[#D4A853] focus:outline-none"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={savingLibrary}
                    onClick={handleSaveNotes}
                    className="flex-1 rounded-xl border border-white/12 bg-white/[0.05] py-2 text-xs font-medium text-[#F2F3F5] transition-colors hover:border-[#D4A853]/50 hover:text-[#D4A853]"
                  >
                    Save Notes
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        if (!requireAuth()) return;
                        setCollectionMenuOpen((v) => !v);
                      }}
                      className="inline-flex h-full items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 text-xs font-medium text-[#F2F3F5] hover:border-white/25"
                    >
                      <FolderPlus className="h-3.5 w-3.5 text-[#D4A853]" />
                      List
                    </button>
                    {collectionMenuOpen && (
                      <div className="absolute right-0 bottom-full z-20 mb-2 w-56 rounded-xl border border-white/12 bg-[#16191F] p-1.5 shadow-2xl">
                        <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#6C7280]">
                          Add to collection
                        </p>
                        {collections.length === 0 ? (
                          <Link
                            href="/library"
                            className="block rounded-lg px-2.5 py-2 text-xs text-[#D4A853] hover:bg-white/5"
                          >
                            + Create a collection in Library
                          </Link>
                        ) : (
                          collections.map((col) => (
                            <button
                              key={col.id}
                              type="button"
                              onClick={() => handleAddToCollection(col.id, col.title)}
                              className="block w-full truncate rounded-lg px-2.5 py-2 text-left text-xs text-[#E5E7EB] hover:bg-white/5"
                            >
                              {col.title}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Structured Game Information */}
            <div className="surface-card space-y-4 rounded-2xl p-5">
              <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-[#E5E7EB]">
                Information
              </h2>
              <dl className="divide-y divide-white/[0.06] text-xs">
                <InfoRow label="Release Date" value={game.releaseDateDisplay} />
                <InfoRow
                  label="Developers"
                  value={game.developers.join(', ') || 'Unknown'}
                />
                <InfoRow
                  label="Publishers"
                  value={game.publishers.join(', ') || 'Unknown'}
                />
                <InfoRow
                  label="Perspective"
                  value={PERSPECTIVE_LABELS[game.perspective]}
                  icon={<Eye className="h-3.5 w-3.5 text-[#6C7280]" />}
                />
                <InfoRow
                  label="Game Modes"
                  value={game.gameModes.join(', ')}
                  icon={<Users className="h-3.5 w-3.5 text-[#6C7280]" />}
                />
                <InfoRow label="Platforms" value={game.platforms.join(', ')} />
                {game.ageRating && (
                  <InfoRow
                    label="Age Rating"
                    value={
                      game.ageRatingDescription
                        ? `${game.ageRating} (${game.ageRatingDescription})`
                        : game.ageRating
                    }
                  />
                )}
              </dl>

              {/* Genres & Themes */}
              <div className="border-t border-white/[0.06] pt-4">
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6C7280]">
                  Genres & Themes
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {game.genres.map((g) => (
                    <Link
                      key={g}
                      href={`/discover?genre=${encodeURIComponent(g.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#E5E7EB] hover:border-[#D4A853]/50 hover:text-[#D4A853]"
                    >
                      {g}
                    </Link>
                  ))}
                  {game.themes.map((t) => (
                    <span
                      key={t}
                      className="rounded-lg border border-[#D4A853]/20 bg-[#D4A853]/8 px-2.5 py-1 text-[11px] text-[#D4A853]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Official Links & Store Purchase */}
              <div className="space-y-2 border-t border-white/[0.06] pt-4">
                {game.purchaseLinks.map((link) => {
                  const href = safeExternalUrl(link.url);
                  if (!href) return null;
                  return (
                    <a
                      key={link.storeName}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl bg-[#F2F3F5] px-4 py-2.5 text-sm font-semibold text-[#090A0C] transition-colors hover:bg-[#D4A853]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ShoppingBag className="h-4 w-4" />
                        View on {link.storeName}
                      </span>
                      <span className="font-mono text-xs">{link.priceDisplay || 'Store →'}</span>
                    </a>
                  );
                })}
                {safeWebsite && (
                  <a
                    href={safeWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-4 py-2 text-xs font-medium text-[#C8CDD6] transition-colors hover:border-white/25 hover:text-[#F2F3F5]"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Official Website
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Related Games Carousel */}
        {related.length > 0 && (
          <section className="mt-20 border-t border-white/8 pt-14">
            <div className="mb-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4A853]">
                Similar Worlds
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F2F3F5]">
                Related Games
              </h2>
            </div>
            <GameCarousel>
              {related.map((g, i) => (
                <div
                  key={g.slug}
                  className="w-[165px] shrink-0 snap-start sm:w-[195px] lg:w-[212px]"
                >
                  <GameCard game={g} index={i} />
                </div>
              ))}
            </GameCarousel>
          </section>
        )}
      </div>

      {/* Cinematic Trailer & Clip Video Player Modal (lazy — mounts only on click) */}
      <VideoPlayerModal
        gameTitle={game.title}
        fallbackPoster={game.artwork.hero}
        items={playableVideos}
        activeIndex={activeVideoIndex}
        onSelectIndex={(idx) => setActiveVideoIndex(idx)}
        onClose={() => setActiveVideoIndex(null)}
      />

      {/* Immersive Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && game.screenshots[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/92 p-4 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute top-5 right-5 rounded-full border border-white/15 bg-white/10 p-2 text-[#F2F3F5] hover:bg-white/20"
              aria-label="Close lightbox"
            >
              <X className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(
                  (lightboxIndex - 1 + game.screenshots.length) % game.screenshots.length
                );
              }}
              className="absolute left-4 rounded-full border border-white/15 bg-black/60 p-3 text-[#F2F3F5] hover:bg-white/15"
              aria-label="Previous screenshot"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <motion.img
              key={game.screenshots[lightboxIndex].url}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              src={game.screenshots[lightboxIndex].url}
              alt={`${game.title} screenshot ${lightboxIndex + 1}`}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85vh] max-w-[92vw] rounded-xl border border-white/10 object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((lightboxIndex + 1) % game.screenshots.length);
              }}
              className="absolute right-4 rounded-full border border-white/15 bg-black/60 p-3 text-[#F2F3F5] hover:bg-white/15"
              aria-label="Next screenshot"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function InfoRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6C7280]">
        {label}
      </dt>
      <dd className="inline-flex items-center gap-1.5 text-right font-medium text-[#E5E7EB]">
        {icon}
        <span>{value}</span>
      </dd>
    </div>
  );
}
