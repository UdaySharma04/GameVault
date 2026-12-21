import crypto from 'node:crypto';
import { mutateStore, readStore } from '@/lib/db/store';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/db/supabase';
import type { ReviewEntry, ReviewReport, UserProfile } from '@/lib/types';

type SupabaseReviewRow = {
  id: string;
  user_id: string;
  game_slug: string | null;
  game_title: string | null;
  game_cover: string | null;
  title: string | null;
  body: string;
  rating: number | null;
  contains_spoilers: boolean;
  platform_played: string | null;
  likes_count: number;
  moderation_status?: string | null;
  created_at: string;
  updated_at: string;
  profiles?:
    | {
        username?: string | null;
        display_name?: string | null;
        is_critic?: boolean | null;
      }
    | Array<{
        username?: string | null;
        display_name?: string | null;
        is_critic?: boolean | null;
      }>
    | null;
};

function mapSupabaseReview(row: SupabaseReviewRow, likedIds: Set<string>): ReviewEntry {
  const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return {
    id: row.id,
    userId: row.user_id,
    username: profile?.username || 'player',
    displayName: profile?.display_name || profile?.username || 'Player',
    isCritic: Boolean(profile?.is_critic),
    gameSlug: row.game_slug || '',
    gameTitle: row.game_title || row.game_slug || '',
    gameCover: row.game_cover || '',
    title: row.title || '',
    body: row.body,
    rating: row.rating !== null && row.rating !== undefined ? Number(row.rating) : null,
    containsSpoilers: Boolean(row.contains_spoilers),
    platformPlayed: row.platform_played,
    likesCount: Number(row.likes_count || 0),
    likedByMe: likedIds.has(row.id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listPublicReviews(options: {
  gameSlug?: string | null;
  userId?: string | null;
  viewerUserId?: string | null;
}): Promise<ReviewEntry[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      let query = supabase
        .from('reviews')
        .select(
          'id, user_id, game_slug, game_title, game_cover, title, body, rating, contains_spoilers, platform_played, likes_count, moderation_status, created_at, updated_at, profiles(username, display_name, is_critic)'
        )
        .eq('moderation_status', 'published')
        .order('created_at', { ascending: false });

      if (options.gameSlug) {
        query = query.eq('game_slug', options.gameSlug);
      }
      if (options.userId) {
        query = query.eq('user_id', options.userId);
      }

      const { data: rows, error } = await query;
      if (!error && rows) {
        const likedIds = new Set<string>();
        if (options.viewerUserId && rows.length > 0) {
          const { data: likes } = await supabase
            .from('review_likes')
            .select('review_id')
            .eq('user_id', options.viewerUserId)
            .in(
              'review_id',
              rows.map((r) => r.id)
            );
          for (const l of likes || []) {
            likedIds.add(l.review_id);
          }
        }
        return (rows as SupabaseReviewRow[]).map((r) => mapSupabaseReview(r, likedIds));
      }
    }
  }

  // Local Dev Mode fallback
  const store = await readStore();
  const likedIds = new Set(
    store.reviewLikes
      .filter((l) => l.userId === options.viewerUserId)
      .map((l) => l.reviewId)
  );
  return store.reviews
    .filter((r) => (!options.gameSlug ? true : r.gameSlug === options.gameSlug))
    .filter((r) => (!options.userId ? true : r.userId === options.userId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({ ...r, likedByMe: likedIds.has(r.id) }));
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

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { error: 'Supabase client unavailable.', status: 500 };
    }

    // Also resolve optional game_id if the game row exists in public.games
    const { data: gameRow } = await supabase
      .from('games')
      .select('id')
      .eq('slug', input.gameSlug)
      .maybeSingle();

    if (roundedRating !== null) {
      const { error: ratingErr } = await supabase.from('ratings').upsert(
        {
          user_id: input.user.id,
          game_id: gameRow?.id ?? null,
          game_slug: input.gameSlug,
          score: roundedRating,
        },
        { onConflict: 'user_id,game_slug' }
      );
      if (ratingErr) {
        return { error: ratingErr.message, status: 400 };
      }
    }

    const { data: upserted, error: revErr } = await supabase
      .from('reviews')
      .upsert(
        {
          user_id: input.user.id,
          game_id: gameRow?.id ?? null,
          game_slug: input.gameSlug,
          game_title: input.gameTitle,
          game_cover: input.gameCover,
          title: input.title.trim(),
          body: input.body.trim(),
          rating: roundedRating,
          contains_spoilers: Boolean(input.containsSpoilers),
          platform_played: input.platformPlayed || 'PC',
          moderation_status: 'published',
        },
        { onConflict: 'user_id,game_slug' }
      )
      .select(
        'id, user_id, game_slug, game_title, game_cover, title, body, rating, contains_spoilers, platform_played, likes_count, moderation_status, created_at, updated_at, profiles(username, display_name, is_critic)'
      )
      .single();

    if (revErr || !upserted) {
      return { error: revErr?.message || 'Unable to publish review.', status: 400 };
    }

    return { review: mapSupabaseReview(upserted as SupabaseReviewRow, new Set()) };
  }

  const review = await mutateStore((store) => {
    const now = new Date().toISOString();
    const existing = store.reviews.find(
      (r) => r.userId === input.user.id && r.gameSlug === input.gameSlug
    );
    if (roundedRating !== null) {
      const rat = store.ratings.find(
        (r) => r.userId === input.user.id && r.gameSlug === input.gameSlug
      );
      if (rat) {
        rat.score = roundedRating;
        rat.updatedAt = now;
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
      existing.platformPlayed = input.platformPlayed ?? existing.platformPlayed;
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
    if (!supabase) return { error: 'Supabase client unavailable.', status: 500 };

    const { data: existing } = await supabase
      .from('reviews')
      .select('id, user_id')
      .eq('id', input.reviewId)
      .maybeSingle();

    if (!existing) return { error: 'Review not found.', status: 404 };
    if (existing.user_id !== input.user.id && input.user.role !== 'admin') {
      return { error: 'Not authorized to edit this review.', status: 403 };
    }

    const patch: Record<string, unknown> = {
      title: input.title.trim(),
      body: input.body.trim(),
    };
    if (input.rating !== undefined) patch.rating = input.rating;
    if (input.containsSpoilers !== undefined) patch.contains_spoilers = input.containsSpoilers;

    const { data: updated, error } = await supabase
      .from('reviews')
      .update(patch)
      .eq('id', input.reviewId)
      .select(
        'id, user_id, game_slug, game_title, game_cover, title, body, rating, contains_spoilers, platform_played, likes_count, moderation_status, created_at, updated_at, profiles(username, display_name, is_critic)'
      )
      .single();

    if (error || !updated) {
      return { error: error?.message || 'Unable to update review.', status: 400 };
    }
    return { review: mapSupabaseReview(updated as SupabaseReviewRow, new Set()) };
  }

  return mutateStore((store) => {
    const rev = store.reviews.find((r) => r.id === input.reviewId);
    if (!rev) return { error: 'Review not found.', status: 404 };
    if (rev.userId !== input.user.id && input.user.role !== 'admin') {
      return { error: 'Not authorized to edit this review.', status: 403 };
    }
    rev.title = input.title.trim();
    rev.body = input.body.trim();
    if (input.rating !== undefined) rev.rating = input.rating;
    if (input.containsSpoilers !== undefined) rev.containsSpoilers = input.containsSpoilers;
    rev.updatedAt = new Date().toISOString();
    return { review: rev };
  });
}

export async function deleteUserReview(input: {
  user: UserProfile;
  reviewId: string;
}): Promise<{ ok: true } | { error: string; status: number }> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { error: 'Supabase client unavailable.', status: 500 };

    const { data: existing } = await supabase
      .from('reviews')
      .select('id, user_id')
      .eq('id', input.reviewId)
      .maybeSingle();

    if (!existing) return { error: 'Review not found.', status: 404 };
    if (existing.user_id !== input.user.id && input.user.role !== 'admin') {
      return { error: 'Not authorized to delete this review.', status: 403 };
    }

    const { error } = await supabase.from('reviews').delete().eq('id', input.reviewId);
    if (error) return { error: error.message, status: 400 };
    return { ok: true };
  }

  return mutateStore((store) => {
    const rev = store.reviews.find((r) => r.id === input.reviewId);
    if (!rev) return { error: 'Review not found.', status: 404 };
    if (rev.userId !== input.user.id && input.user.role !== 'admin') {
      return { error: 'Not authorized to delete this review.', status: 403 };
    }
    store.reviews = store.reviews.filter((r) => r.id !== input.reviewId);
    store.reviewLikes = store.reviewLikes.filter((l) => l.reviewId !== input.reviewId);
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
      await supabase
        .from('review_likes')
        .delete()
        .eq('user_id', input.userId)
        .eq('review_id', input.reviewId);
    } else {
      const { error } = await supabase
        .from('review_likes')
        .insert({ user_id: input.userId, review_id: input.reviewId });
      if (error) return null;
      liked = true;
    }

    const { data: updated } = await supabase
      .from('reviews')
      .select('likes_count')
      .eq('id', input.reviewId)
      .maybeSingle();

    return { liked, likesCount: Number(updated?.likes_count ?? 0) };
  }

  return mutateStore((store) => {
    const review = store.reviews.find((r) => r.id === input.reviewId);
    if (!review) return null;
    const idx = store.reviewLikes.findIndex(
      (l) => l.userId === input.userId && l.reviewId === input.reviewId
    );
    let liked = false;
    if (idx >= 0) {
      store.reviewLikes.splice(idx, 1);
      review.likesCount = Math.max(0, review.likesCount - 1);
    } else {
      store.reviewLikes.push({ userId: input.userId, reviewId: input.reviewId });
      review.likesCount += 1;
      liked = true;
    }
    return { liked, likesCount: review.likesCount };
  });
}

export async function submitReviewReport(input: {
  userId: string;
  reviewId: string;
  reason: string;
}): Promise<{ report: ReviewReport } | { error: string; status: number }> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { error: 'Supabase client unavailable.', status: 500 };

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
      return { error: error?.message || 'Unable to submit report.', status: 400 };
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
      (r) => r.reviewId === input.reviewId && r.reporterUserId === input.userId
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
    const { data: gameRow } = await supabase
      .from('games')
      .select('id')
      .eq('slug', input.gameSlug)
      .maybeSingle();

    const { data } = await supabase
      .from('ratings')
      .upsert(
        {
          user_id: input.userId,
          game_id: gameRow?.id ?? null,
          game_slug: input.gameSlug,
          score: rounded,
        },
        { onConflict: 'user_id,game_slug' }
      )
      .select('*')
      .single();

    return data
      ? {
          id: data.id,
          userId: data.user_id,
          gameSlug: data.game_slug,
          score: Number(data.score),
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        }
      : null;
  }

  return mutateStore((store) => {
    const now = new Date().toISOString();
    const existing = store.ratings.find(
      (r) => r.userId === input.userId && r.gameSlug === input.gameSlug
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

export async function deleteUserRating(input: { userId: string; gameSlug: string }) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return;
    await supabase
      .from('ratings')
      .delete()
      .eq('user_id', input.userId)
      .eq('game_slug', input.gameSlug);
    return;
  }

  await mutateStore((store) => {
    store.ratings = store.ratings.filter(
      (r) => !(r.userId === input.userId && r.gameSlug === input.gameSlug)
    );
  });
}

export async function getUserRatingForGame(userId: string, gameSlug: string): Promise<number | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase
        .from('ratings')
        .select('score')
        .eq('user_id', userId)
        .eq('game_slug', gameSlug)
        .maybeSingle();
      if (data) return Number(data.score);
    }
  }
  const store = await readStore();
  return store.ratings.find((r) => r.userId === userId && r.gameSlug === gameSlug)?.score ?? null;
}

export async function getAllRatingsBySlug(): Promise<Map<string, number[]>> {
  const map = new Map<string, number[]>();
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.from('ratings').select('game_slug, score');
      if (!error && data) {
        for (const r of data) {
          if (!r.game_slug) continue;
          const list = map.get(r.game_slug) || [];
          list.push(Number(r.score));
          map.set(r.game_slug, list);
        }
        return map;
      }
    }
  }
  const store = await readStore();
  for (const r of store.ratings) {
    const list = map.get(r.gameSlug) || [];
    list.push(r.score);
    map.set(r.gameSlug, list);
  }
  return map;
}
