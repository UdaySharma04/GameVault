import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Calendar,
  Lock,
  Bookmark,
  CheckCircle2,
  MessageSquare,
  Star,
  Settings,
  Globe,
} from 'lucide-react';
import { getCurrentUser, getUserByUsername } from '@/lib/auth';
import { getAllGames } from '@/lib/db/catalog';
import { listPublicReviews } from '@/lib/db/reviews';
import { readStore } from '@/lib/db/store';
import { GameImage } from '@/components/game-image';
import { StarRating } from '@/components/star-rating';

export const dynamic = 'force-dynamic';

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [profile, viewer] = await Promise.all([
    getUserByUsername(username),
    getCurrentUser(),
  ]);

  if (!profile) notFound();
  const isOwner = viewer?.id === profile.id;
  const isPrivate = profile.profileVisibility === 'private' && !isOwner;

  const [store, games, reviews] = await Promise.all([
    readStore(),
    getAllGames(),
    listPublicReviews({ userId: profile.id, viewerUserId: viewer?.id ?? null }),
  ]);

  const gameMap = new Map(games.map((g) => [g.slug, g]));
  const libEntries = store.library.filter((l) => l.userId === profile.id);
  const completedCount = libEntries.filter((l) => l.status === 'completed').length;
  const ratings = store.ratings.filter((r) => r.userId === profile.id);
  const avgRating = ratings.length
    ? (ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length).toFixed(1)
    : '—';
  const collections = store.collections.filter(
    (c) => c.userId === profile.id && (c.isPublic || isOwner)
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="surface-card mb-10 flex flex-col justify-between gap-6 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-5">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              className="h-20 w-20 rounded-2xl border border-white/15 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#D4A853]/35 bg-[#D4A853]/15 font-display text-3xl font-semibold text-[#D4A853]">
              {profile.displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold text-[#F5F6F8] sm:text-3xl">
                {profile.displayName}
              </h1>
              {profile.isCritic && (
                <span className="rounded bg-[#D4A853]/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#D4A853]">
                  Critic
                </span>
              )}
              {profile.profileVisibility === 'private' && (
                <span className="inline-flex items-center gap-1 rounded bg-white/8 px-2 py-0.5 font-mono text-[10px] text-[#9CA3AF]">
                  <Lock className="h-3 w-3" /> Private
                </span>
              )}
            </div>
            <p className="font-mono text-xs text-[#8C93A1]">@{profile.username}</p>
            {profile.bio && (
              <p className="mt-2 max-w-xl text-sm text-[#C2C7D0]">{profile.bio}</p>
            )}
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#7E8594]">
              <Calendar className="h-3.5 w-3.5" />
              Joined {new Date(profile.joinedAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>

        {isOwner && (
          <Link
            href="/settings"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-[#F2F3F5] hover:border-[#D4A853]/50 hover:text-[#D4A853]"
          >
            <Settings className="h-4 w-4" />
            Edit Profile & Settings
          </Link>
        )}
      </div>

      {isPrivate ? (
        <div className="surface-card flex flex-col items-center justify-center rounded-2xl py-20 text-center">
          <Lock className="h-8 w-8 text-[#6C7280]" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[#F2F3F5]">
            This profile is private
          </h2>
          <p className="mt-1 text-sm text-[#8C93A1]">
            @{profile.username} has chosen to keep their gaming activity private.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <ProfileStat label="Games Tracked" value={String(libEntries.length)} icon={<Bookmark className="h-4 w-4 text-[#D4A853]" />} />
            <ProfileStat label="Completed" value={String(completedCount)} icon={<CheckCircle2 className="h-4 w-4 text-[#6AB08A]" />} />
            <ProfileStat label="Reviews" value={String(reviews.length)} icon={<MessageSquare className="h-4 w-4 text-[#5BA4CF]" />} />
            <ProfileStat label="Avg Rating" value={avgRating} icon={<Star className="h-4 w-4 text-[#D4A853]" />} />
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Collections */}
            <div className="space-y-4 lg:col-span-5">
              <h2 className="font-display text-xl font-semibold text-[#F2F3F5]">
                Collections ({collections.length})
              </h2>
              {collections.length === 0 ? (
                <p className="surface-card rounded-2xl p-6 text-sm text-[#8C93A1]">
                  No public collections yet.
                </p>
              ) : (
                collections.map((col) => (
                  <Link
                    key={col.id}
                    href={`/collections/${col.id}`}
                    className="surface-card block rounded-2xl p-5 transition-colors hover:border-[#D4A853]/40"
                  >
                    <div className="mb-3 grid grid-cols-4 gap-1.5">
                      {col.items.slice(0, 4).map((item) => {
                        const g = gameMap.get(item.gameSlug);
                        return (
                          <div key={item.gameSlug} className="aspect-[2/3] overflow-hidden rounded-md bg-[#1A1D24]">
                            <GameImage src={g?.artwork.cover} alt={g?.title || item.gameSlug} />
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-[#7E8594]">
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
                    <h3 className="mt-1 font-display text-base font-semibold text-[#F2F3F5]">
                      {col.title}
                    </h3>
                  </Link>
                ))
              )}
            </div>

            {/* Recent Reviews */}
            <div className="space-y-4 lg:col-span-7">
              <h2 className="font-display text-xl font-semibold text-[#F2F3F5]">
                Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="surface-card rounded-2xl p-6 text-sm text-[#8C93A1]">
                  No published reviews yet.
                </p>
              ) : (
                reviews.map((rev) => (
                  <article key={rev.id} className="surface-card flex gap-4 rounded-2xl p-5">
                    <Link
                      href={`/games/${rev.gameSlug}`}
                      className="hidden h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-[#1A1D24] sm:block"
                    >
                      <GameImage src={rev.gameCover} alt={rev.gameTitle} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/games/${rev.gameSlug}`}
                          className="font-display text-sm font-semibold text-[#F2F3F5] hover:text-[#D4A853]"
                        >
                          {rev.gameTitle}
                        </Link>
                        {rev.rating && <StarRating value={rev.rating} size="sm" readonly />}
                      </div>
                      <h3 className="mt-1 text-sm font-medium text-[#E5E7EB]">{rev.title}</h3>
                      <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#9CA3AF]">
                        {rev.body}
                      </p>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ProfileStat({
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
