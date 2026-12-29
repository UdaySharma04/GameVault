'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Heart, ShieldAlert, MessageSquare, Layers, Globe } from 'lucide-react';
import type { CollectionEntry, ReviewEntry } from '@/lib/types';
import { GameImage } from '@/components/game-image';
import { UserAvatar } from '@/components/user-avatar';
import { StarRating } from '@/components/star-rating';
import { useAuth, useToast } from '@/components/providers';
import { formatRelativeTime } from '@/lib/utils';

export function CommunityClient({
  initialReviews,
  initialCollections,
}: {
  initialReviews: ReviewEntry[];
  initialCollections: CollectionEntry[];
}) {
  const { user, openAuthModal } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<'reviews' | 'collections'>('reviews');
  const [reviews, setReviews] = useState(initialReviews);
  const [collections, setCollections] = useState(initialCollections);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const toggleReviewLike = async (id: string) => {
    if (!user) {
      openAuthModal('login');
      toast('Sign in to like reviews.', 'info');
      return;
    }
    const res = await fetch(`/api/reviews/${id}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, likedByMe: data.liked, likesCount: data.likesCount } : r))
      );
    }
  };

  const toggleColLike = async (id: string) => {
    if (!user) {
      openAuthModal('login');
      toast('Sign in to like collections.', 'info');
      return;
    }
    const res = await fetch(`/api/collections/${id}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setCollections((prev) =>
        prev.map((c) => (c.id === id ? { ...c, likedByMe: data.liked, likesCount: data.likesCount } : c))
      );
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/8 pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4A853]">
            Player Voices
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F2F3F5] sm:text-5xl">
            Community
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A7B3] sm:text-[15px]">
            Recent critical verdicts, deep-dive player reviews, and hand-curated themed collections.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/10 bg-[#111317] p-1">
          {([
            { id: 'reviews', label: `Reviews (${reviews.length})`, icon: MessageSquare },
            { id: 'collections', label: `Collections (${collections.length})`, icon: Layers },
          ] as const).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
                  tab === item.id ? 'text-[#F2F3F5]' : 'text-[#8C93A1] hover:text-[#E5E7EB]'
                }`}
              >
                {tab === item.id && (
                  <motion.span
                    layoutId="community-tab-pill"
                    className="absolute inset-0 rounded-lg bg-[#1D2129]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5 text-[#D4A853]" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'reviews' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {reviews.map((rev) => {
            const hidden = rev.containsSpoilers && !revealed.has(rev.id);
            return (
              <article key={rev.id} className="surface-card flex gap-4 rounded-2xl p-5">
                <Link
                  href={`/games/${rev.gameSlug}`}
                  className="hidden h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-[#1A1D24] sm:block"
                >
                  <GameImage src={rev.gameCover} alt={rev.gameTitle} />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserAvatar src={rev.avatarUrl} name={rev.displayName} size="xs" />
                      <Link
                        href={`/profile/${rev.username}`}
                        className="text-xs font-medium text-[#E5E7EB] hover:text-[#D4A853] transition-colors"
                      >
                        {rev.displayName}
                      </Link>
                      {rev.isCritic && (
                        <span className="rounded bg-[#D4A853]/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#D4A853]">
                          Critic
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-[#6C7280]">
                      {formatRelativeTime(rev.createdAt)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/games/${rev.gameSlug}`}
                      className="font-display text-sm font-semibold text-[#F2F3F5] hover:text-[#D4A853]"
                    >
                      {rev.gameTitle}
                    </Link>
                    {rev.rating && <StarRating value={rev.rating} size="sm" readonly />}
                  </div>

                  <h2 className="mt-2 font-display text-base font-semibold text-[#E5E7EB]">
                    {rev.title}
                  </h2>

                  {hidden ? (
                    <button
                      type="button"
                      onClick={() => setRevealed((prev) => new Set(prev).add(rev.id))}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#D4A853]/30 bg-[#D4A853]/10 px-3 py-1.5 text-xs text-[#D4A853]"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Spoiler warning — reveal review
                    </button>
                  ) : (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A1A7B3] sm:text-sm">
                      {rev.body}
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                    <button
                      type="button"
                      onClick={() => toggleReviewLike(rev.id)}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                        rev.likedByMe ? 'text-[#C96A6A]' : 'text-[#8C93A1] hover:text-[#F2F3F5]'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${rev.likedByMe ? 'fill-current' : ''}`} />
                      {rev.likesCount} helpful
                    </button>
                    <Link
                      href={`/games/${rev.gameSlug}`}
                      className="text-xs font-medium text-[#D4A853] hover:underline"
                    >
                      View game →
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {collections.map((col) => (
            <article
              key={col.id}
              id={`collection-${col.id}`}
              className="surface-card flex flex-col rounded-2xl p-5"
            >
              <div className="mb-4 grid grid-cols-4 gap-1.5">
                {col.items.slice(0, 4).map((item) => (
                  <Link
                    key={item.gameSlug}
                    href={`/games/${item.gameSlug}`}
                    className="aspect-[2/3] overflow-hidden rounded-lg bg-[#1A1D24]"
                  >
                    <GameImage
                      src={item.gameCover}
                      alt={item.gameTitle || item.gameSlug}
                      imgClassName="transition-transform duration-500 hover:scale-105"
                    />
                  </Link>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#6C7280]">
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3 w-3 text-[#6AB08A]" />
                  Public list · {col.items.length} games
                </span>
                <span>by {col.displayName}</span>
              </div>
              <Link
                href={`/collections/${col.id}`}
                className="mt-2 font-display text-lg font-semibold text-[#F2F3F5] hover:text-[#D4A853]"
              >
                {col.title}
              </Link>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-[#9CA3AF]">
                {col.description}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => toggleColLike(col.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                    col.likedByMe ? 'text-[#C96A6A]' : 'text-[#8C93A1] hover:text-[#F2F3F5]'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${col.likedByMe ? 'fill-current' : ''}`} />
                  {col.likesCount}
                </button>
                <span className="font-mono text-[10px] text-[#6C7280]">
                  Updated {formatRelativeTime(col.updatedAt)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
