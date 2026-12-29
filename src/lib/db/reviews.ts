
import crypto from 'node:crypto';
import { mutateStore, readStore } from '@/lib/db/store';
import {
  createSupabaseServerClient,
  createSupabaseAdminClient,
  isSupabaseConfigured,
} from '@/lib/db/supabase';
import type { ReviewEntry, ReviewReport, UserProfile } from '@/lib/types';

type ProfileRow = {
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  is_critic?: boolean | null;
};

type GameRow = {
  slug?: string | null;
  title?: string | null;
  artwork?: Array<{ url?: string | null; kind?: string | null }> | null;
};

type SupabaseReviewRow = {
  id: string;
  user_id: string;
  game_id: string;
  title: string | null;
  body: string;
  rating: number | null;
  contains_spoilers: boolean;
  platform_played: string | null;
  likes_count: number;
  created_at: string;
  updated_at: string;
  profiles?: ProfileRow | ProfileRow[] | null;
  games?: GameRow | GameRow[] | null;
};

function first<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function mapSupabaseReview(
  row: SupabaseReviewRow,
  likedIds: Set<string>
): ReviewEntry {
  const profile = first(row.profiles);
  const game = first(row.games);
  const cover =
    game?.artwork?.find((item) => item.kind === 'cover')?.url || '';

  return {
    id: row.id,
    userId: row.user_id,
    username: profile?.username || 'player',
    displayName:
      profile?.display_name || profile?.username || 'Player',
    avatarUrl: profile?.avatar_url || null,
    isCritic: Boolean(profile?.is_critic),
    gameSlug: game?.slug || '',
    gameTitle: game?.title || '',
    gameCover: cover,
    title: row.title || '',
    body: row.body,
    rating:
      row.rating !== null && row.rating !== undefined
        ? Number(row.rating)
        : null,
    containsSpoilers: Boolean(row.contains_spoilers),
    platformPlayed: row.platform_played,
    likesCount: Number(row.likes_count || 0),
    likedByMe: likedIds.has(row.id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const REVIEW_SELECT =
  'id, user_id, game_id, title, body, rating, contains_spoilers, platform_played, likes_count, created_at, updated_at, profiles!reviews_user_id_fkey(username, display_name, avatar_url, is_critic) , games(slug, title, artwork(url, kind))';

async function resolveGameId(
  gameSlug: string,
  gameTitle: string
): Promise<{ id: string } | { error: string }> {
  const admin = createSupabaseAdminClient();

  if (!admin) {
    return {
      error:
        'The server database admin client is unavailable. Check SUPABASE_SERVICE_ROLE_KEY in your server environment.',
    };
  }

  const { data: existing, error: lookupError } = await admin
    .from('games')
    .select('id')
    .eq('slug', gameSlug)
    .maybeSingle();

  if (lookupError) {
    return { error: lookupError.message };
  }

  if (existing?.id) {
    return { id: existing.id };
  }

  const { data: created, error: insertError } = await admin
    .from('games')
    .insert({
      slug: gameSlug,
      title: gameTitle,
    })
    .select('id')
    .single();

  if (insertError || !created) {
    // Handle a possible simultaneous insert by another request.
    const { data: retry } = await admin
      .from('games')
      .select('id')
      .eq('slug', gameSlug)
      .maybeSingle();

    if (retry?.id) {
      return { id: retry.id };
    }

    return {
      error: insertError?.message || 'Unable to create the game record.',
    };
  }

  return { id: created.id };
}

export async function listPublicReviews(options: {
  gameSlug?: string | null;
  userId?: string | null;
  viewerUserId?: string | null;
}): Promise<ReviewEntry[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();

    if (!supabase) return [];

    let gameId: string | null = null;

    if (options.gameSlug) {
      const { data: game, error } = await supabase
        .from('games')
        .select('id')
        .eq('slug', options.gameSlug)
        .maybeSingle();

      if (error || !game) return [];
      gameId = game.id;
    }

    let query = supabase
      .from('reviews')
      .select(REVIEW_SELECT)
      .order('created_at', { ascending: false });

    if (gameId) query = query.eq('game_id', gameId);
    if (options.userId) query = query.eq('user_id', options.userId);

    const { data: rows, error } = await query;

    if (error || !rows) {
      console.error('Unable to load public reviews:', error?.message);
      return [];
    }

    const likedIds = new Set<string>();

    if (options.viewerUserId && rows.length > 0) {
      const { data: likes } = await supabase
        .from('review_likes')
        .select('review_id')
        .eq('user_id', options.viewerUserId)
        .in(
          'review_id',
          rows.map((row) => row.id)
        );

      for (const like of likes || []) {
        likedIds.add(like.review_id);
      }
    }

    return (rows as unknown as SupabaseReviewRow[]).map((row) =>
      mapSupabaseReview(row, likedIds)
    );
  }

  const store = await readStore();

  const likedIds = new Set(
    store.reviewLikes
      .filter((like) => like.userId === options.viewerUserId)
      .map((like) => like.reviewId)
  );

  const userAvatarById = new Map(
    store.users.map((u) => [u.id, u.avatarUrl || null])
  );

  return store.reviews
    .filter((review) =>
      options.gameSlug ? review.gameSlug === options.gameSlug : true
    )
    .filter((review) =>
      options.userId ? review.userId === options.userId : true
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((review) => ({
      ...review,
      avatarUrl: userAvatarById.get(review.userId) ?? review.avatarUrl ?? null,
      likedByMe: likedIds.has(review.id),
    }));
}

export async function upsertUserReview(input: {
  user: UserProfile;
  gameSlug: string;
  gameTitle: string;
  gameCover: string;
  title: string;
  body: string;
  rating?: number | null;
  containsSpoilers?: boolean;
  platformPlayed?: string | null;
}): Promise<{ review: ReviewEntry } | { error: string; status: number }> {
  const roundedRating =
    input.rating !== null && input.rating !== undefined
      ? Math.round(input.rating * 2) / 2
      : null;

  if (!input.body.trim()) {
    return { error: 'Review text cannot be empty.', status: 400 };
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return { error: 'Supabase client unavailable.', status: 500 };
    }

    const gameResult = await resolveGameId(
      input.gameSlug,
      input.gameTitle
    );

    if ('error' in gameResult) {
      return { error: gameResult.error, status: 500 };
    }

    if (roundedRating !== null) {
      const { error: ratingError } = await supabase
        .from('ratings')
        .upsert(
          {
            user_id: input.user.id,
            game_id: gameResult.id,
            score: roundedRating,
          },
          { onConflict: 'user_id,game_id' }
        );

      if (ratingError) {
        return { error: ratingError.message, status: 400 };
      }
    }

    const { data, error } = await supabase
      .from('reviews')
      .upsert(
        {
          user_id: input.user.id,
          game_id: gameResult.id,
          title: input.title.trim() || null,
          body: input.body.trim(),
          rating: roundedRating,
          contains_spoilers: Boolean(input.containsSpoilers),
          platform_played: input.platformPlayed || 'PC',
        },
        { onConflict: 'user_id,game_id' }
      )
      .select(REVIEW_SELECT)
      .single();

    if (error || !data) {
      return {
        error: error?.message || 'Unable to publish review.',
        status: 400,
      };
    }

    return {
      review: mapSupabaseReview(
        data as unknown as SupabaseReviewRow,
        new Set()
      ),
    };
  }

  const review = await mutateStore((store) => {
    const now = new Date().toISOString();

    const existing = store.reviews.find(
      (item) =>
        item.userId === input.user.id &&
        item.gameSlug === input.gameSlug
    );

    if (roundedRating !== null) {
      const existingRating = store.ratings.find(
        (item) =>
          item.userId === input.user.id &&
          item.gameSlug === input.gameSlug
      );

      if (existingRating) {
        existingRating.score = roundedRating;
        existingRating.updatedAt = now;
      } else {
        store.ratings.push({
          id: `rat-${crypto.randomUUID()}`,
          userId: input.user.id,
          gameSlug: input.gameSlug,
          score: roundedRating,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    if (existing) {
      existing.title = input.title.trim();
      existing.body = input.body.trim();
      existing.rating = roundedRating ?? existing.rating;
      existing.containsSpoilers = Boolean(input.containsSpoilers);
      existing.platformPlayed =
        input.platformPlayed ?? existing.platformPlayed;
      existing.updatedAt = now;
      return existing;
    }

    const created: ReviewEntry = {
      id: `rev-${crypto.randomUUID()}`,
      userId: input.user.id,
      username: input.user.username,
      displayName: input.user.displayName,
      isCritic: input.user.isCritic,
      gameSlug: input.gameSlug,
      gameTitle: input.gameTitle,
      gameCover: input.gameCover,
      title: input.title.trim(),
      body: input.body.trim(),
      rating: roundedRating,
      containsSpoilers: Boolean(input.containsSpoilers),
      platformPlayed: input.platformPlayed || 'PC',
      likesCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    store.reviews.unshift(created);
    return created;
  });

  return { review };
}

export async function updateUserReview(input: {
  user: UserProfile;
  reviewId: string;
  title: string;
  body: string;
  rating?: number | null;
  containsSpoilers?: boolean;
}): Promise<{ review: ReviewEntry } | { error: string; status: number }> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return { error: 'Supabase client unavailable.', status: 500 };
    }

    const { data: existing, error: lookupError } = await supabase
      .from('reviews')
      .select('id, user_id')
      .eq('id', input.reviewId)
      .maybeSingle();

    if (lookupError || !existing) {
      return { error: 'Review not found.', status: 404 };
    }

    if (
      existing.user_id !== input.user.id &&
      input.user.role !== 'admin'
    ) {
      return {
        error: 'Not authorized to edit this review.',
        status: 403,
      };
    }

    const patch: Record<string, unknown> = {
      title: input.title.trim() || null,
      body: input.body.trim(),
    };

    if (input.rating !== undefined) {
      patch.rating =
        input.rating === null
          ? null
          : Math.round(input.rating * 2) / 2;
    }

    if (input.containsSpoilers !== undefined) {
      patch.contains_spoilers = input.containsSpoilers;
    }

    const { data, error } = await supabase
      .from('reviews')
      .update(patch)
      .eq('id', input.reviewId)
      .select(REVIEW_SELECT)
      .single();

    if (error || !data) {
      return {
        error: error?.message || 'Unable to update review.',
        status: 400,
      };
    }

    return {
      review: mapSupabaseReview(
        data as unknown as SupabaseReviewRow,
        new Set()
      ),
    };
  }

  return mutateStore((store) => {
    const review = store.reviews.find(
      (item) => item.id === input.reviewId
    );

    if (!review) {
      return { error: 'Review not found.', status: 404 };
    }

    if (
      review.userId !== input.user.id &&
      input.user.role !== 'admin'
    ) {
      return {
        error: 'Not authorized to edit this review.',
        status: 403,
      };
    }

    review.title = input.title.trim();
    review.body = input.body.trim();

    if (input.rating !== undefined) review.rating = input.rating;
    if (input.containsSpoilers !== undefined) {
      review.containsSpoilers = input.containsSpoilers;
    }

    review.updatedAt = new Date().toISOString();

    return { review };
  });
}

export async function deleteUserReview(input: {
  user: UserProfile;
  reviewId: string;
}): Promise<{ ok: true } | { error: string; status: number }> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return { error: 'Supabase client unavailable.', status: 500 };
    }

    const { data: existing } = await supabase
      .from('reviews')
      .select('id, user_id')
      .eq('id', input.reviewId)
      .maybeSingle();

    if (!existing) {
      return { error: 'Review not found.', status: 404 };
    }

    if (
      existing.user_id !== input.user.id &&
      input.user.role !== 'admin'
    ) {
      return {
        error: 'Not authorized to delete this review.',
        status: 403,
      };
    }

    const { error } = await supabase
      .from('reviews')
      .delete()
      .eq('id', input.reviewId);

    if (error) {
      return { error: error.message, status: 400 };
    }

    return { ok: true };
  }

  return mutateStore((store) => {
    const review = store.reviews.find(
      (item) => item.id === input.reviewId
    );

    if (!review) {
      return { error: 'Review not found.', status: 404 };
    }

    if (
      review.userId !== input.user.id &&
      input.user.role !== 'admin'
    ) {
      return {
        error: 'Not authorized to delete this review.',
        status: 403,
      };
    }

    store.reviews = store.reviews.filter(
      (item) => item.id !== input.reviewId
    );

    store.reviewLikes = store.reviewLikes.filter(
      (like) => like.reviewId !== input.reviewId
    );

    return { ok: true };
  });
}

export async function toggleUserReviewLike(input: {
  userId: string;
  reviewId: string;
}): Promise<{ liked: boolean; likesCount: number } | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();

    if (!supabase) return null;

    const { data: existingLike } = await supabase
      .from('review_likes')
      .select('review_id')
      .eq('user_id', input.userId)
      .eq('review_id', input.reviewId)
      .maybeSingle();

    let liked = false;

    if (existingLike) {
      const { error } = await supabase
        .from('review_likes')
        .delete()
        .eq('user_id', input.userId)
        .eq('review_id', input.reviewId);

      if (error) return null;
    } else {
      const { error } = await supabase
        .from('review_likes')
        .insert({
          user_id: input.userId,
          review_id: input.reviewId,
        });

      if (error) return null;
      liked = true;
    }

    const { count, error: countError } = await supabase
      .from('review_likes')
      .select('*', { count: 'exact', head: true })
      .eq('review_id', input.reviewId);

    if (countError) return null;

    return {
      liked,
      likesCount: count ?? 0,
    };
  }

  return mutateStore((store) => {
    const review = store.reviews.find(
      (item) => item.id === input.reviewId
    );

    if (!review) return null;

    const index = store.reviewLikes.findIndex(
      (like) =>
        like.userId === input.userId &&
        like.reviewId === input.reviewId
    );

    let liked = false;

    if (index >= 0) {
      store.reviewLikes.splice(index, 1);
      review.likesCount = Math.max(0, review.likesCount - 1);
    } else {
      store.reviewLikes.push({
        userId: input.userId,
        reviewId: input.reviewId,
      });
      review.likesCount += 1;
      liked = true;
    }

    return {
      liked,
      likesCount: review.likesCount,
    };
  });
}

export async function submitReviewReport(input: {
  userId: string;
  reviewId: string;
  reason: string;
}): Promise<
  { report: ReviewReport } | { error: string; status: number }
> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return { error: 'Supabase client unavailable.', status: 500 };
    }

    const { data, error } = await supabase
      .from('review_reports')
      .upsert(
        {
          review_id: input.reviewId,
          reporter_user_id: input.userId,
          reason: input.reason.trim(),
          status: 'open',
        },
        { onConflict: 'review_id,reporter_user_id' }
      )
      .select('*')
      .single();

    if (error || !data) {
      return {
        error: error?.message || 'Unable to submit report.',
        status: 400,
      };
    }

    return {
      report: {
        id: data.id,
        reviewId: data.review_id,
        reporterUserId: data.reporter_user_id,
        reason: data.reason,
        status: data.status,
        createdAt: data.created_at,
      },
    };
  }

  const report = await mutateStore((store) => {
    const existing = store.reviewReports.find(
      (item) =>
        item.reviewId === input.reviewId &&
        item.reporterUserId === input.userId
    );

    if (existing) return existing;

    const created: ReviewReport = {
      id: `rep-${crypto.randomUUID()}`,
      reviewId: input.reviewId,
      reporterUserId: input.userId,
      reason: input.reason.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    store.reviewReports.unshift(created);
    return created;
  });

  return { report };
}

export async function upsertUserRating(input: {
  userId: string;
  gameSlug: string;
  score: number;
}) {
  const rounded = Math.round(input.score * 2) / 2;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();

    if (!supabase) return null;

    const admin = createSupabaseAdminClient();

    if (!admin) return null;

    const { data: game } = await admin
      .from('games')
      .select('id')
      .eq('slug', input.gameSlug)
      .maybeSingle();

    if (!game) return null;

    const { data, error } = await supabase
      .from('ratings')
      .upsert(
        {
          user_id: input.userId,
          game_id: game.id,
          score: rounded,
        },
        { onConflict: 'user_id,game_id' }
      )
      .select('*')
      .single();

    if (error || !data) return null;

    return {
      id: data.id,
      userId: data.user_id,
      gameSlug: input.gameSlug,
      score: Number(data.score),
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  return mutateStore((store) => {
    const now = new Date().toISOString();

    const existing = store.ratings.find(
      (item) =>
        item.userId === input.userId &&
        item.gameSlug === input.gameSlug
    );

    if (existing) {
      existing.score = rounded;
      existing.updatedAt = now;
      return existing;
    }

    const created = {
      id: `rat-${crypto.randomUUID()}`,
      userId: input.userId,
      gameSlug: input.gameSlug,
      score: rounded,
      createdAt: now,
      updatedAt: now,
    };

    store.ratings.push(created);
    return created;
  });
}

export async function deleteUserRating(input: {
  userId: string;
  gameSlug: string;
}) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const admin = createSupabaseAdminClient();

    if (!supabase || !admin) return;

    const { data: game } = await admin
      .from('games')
      .select('id')
      .eq('slug', input.gameSlug)
      .maybeSingle();

    if (!game) return;

    await supabase
      .from('ratings')
      .delete()
      .eq('user_id', input.userId)
      .eq('game_id', game.id);

    return;
  }

  await mutateStore((store) => {
    store.ratings = store.ratings.filter(
      (item) =>
        !(
          item.userId === input.userId &&
          item.gameSlug === input.gameSlug
        )
    );
  });
}

export async function getUserRatingForGame(
  userId: string,
  gameSlug: string
): Promise<number | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const admin = createSupabaseAdminClient();

    if (supabase && admin) {
      const { data: game } = await admin
        .from('games')
        .select('id')
        .eq('slug', gameSlug)
        .maybeSingle();

      if (game) {
        const { data, error } = await supabase
          .from('ratings')
          .select('score')
          .eq('user_id', userId)
          .eq('game_id', game.id)
          .maybeSingle();

        if (!error && data) return Number(data.score);
      }
    }

    return null;
  }

  const store = await readStore();

  return (
    store.ratings.find(
      (item) => item.userId === userId && item.gameSlug === gameSlug
    )?.score ?? null
  );
}

export async function getAllRatingsBySlug(): Promise<
  Map<string, number[]>
> {
  const map = new Map<string, number[]>();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();

    if (supabase) {
      const { data, error } = await supabase
        .from('ratings')
        .select('score, games(slug)');

      if (!error && data) {
        for (const row of data) {
          const game = first(row.games as { slug?: string | null } | { slug?: string | null }[] | null);
          const slug = game?.slug;

          if (!slug) continue;

          const scores = map.get(slug) || [];
          scores.push(Number(row.score));
          map.set(slug, scores);
        }

        return map;
      }
    }

    return map;
  }

  const store = await readStore();

  for (const rating of store.ratings) {
    const scores = map.get(rating.gameSlug) || [];
    scores.push(rating.score);
    map.set(rating.gameSlug, scores);
  }

  return map;
}
