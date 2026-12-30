import crypto from 'node:crypto';
import { mutateStore, readStore } from '@/lib/db/store';
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  isSupabaseConfigured,
} from '@/lib/db/supabase';
import type { GameVerdict, VerdictSummary } from '@/lib/types';

export const VERDICT_KEYS: GameVerdict[] = [
  'skip',
  'timepass',
  'go_for_it',
  'masterpiece',
];

function buildVerdictSummary(
  counts: Record<GameVerdict, number>,
  userVerdict: GameVerdict | null
): VerdictSummary {
  const totalVotes = VERDICT_KEYS.reduce((sum, key) => sum + (counts[key] || 0), 0);

  if (totalVotes === 0) {
    return {
      totalVotes: 0,
      counts: { skip: 0, timepass: 0, go_for_it: 0, masterpiece: 0 },
      percentages: { skip: 0, timepass: 0, go_for_it: 0, masterpiece: 0 },
      dominantVerdict: null,
      dominantPercentage: 0,
      userVerdict,
    };
  }

  // Largest-remainder rounding so percentages sum to 100%
  const exact = VERDICT_KEYS.map((k) => ((counts[k] || 0) / totalVotes) * 100);
  const floored = exact.map((v) => Math.floor(v));
  let remainder = 100 - floored.reduce((acc, v) => acc + v, 0);

  const order = exact
    .map((v, idx) => ({ idx, frac: v - floored[idx], count: counts[VERDICT_KEYS[idx]] || 0 }))
    .sort((a, b) => b.frac - a.frac || b.count - a.count);

  for (let i = 0; i < order.length && remainder > 0; i++) {
    floored[order[i].idx] += 1;
    remainder -= 1;
  }

  const percentages: Record<GameVerdict, number> = {
    skip: floored[0],
    timepass: floored[1],
    go_for_it: floored[2],
    masterpiece: floored[3],
  };

  // Pick highest count; break ties toward more positive verdict order
  let dominantVerdict: GameVerdict = VERDICT_KEYS[0];
  let bestCount = -1;
  for (const key of VERDICT_KEYS) {
    if ((counts[key] || 0) >= bestCount) {
      bestCount = counts[key] || 0;
      dominantVerdict = key;
    }
  }

  return {
    totalVotes,
    counts: {
      skip: counts.skip || 0,
      timepass: counts.timepass || 0,
      go_for_it: counts.go_for_it || 0,
      masterpiece: counts.masterpiece || 0,
    },
    percentages,
    dominantVerdict,
    dominantPercentage: percentages[dominantVerdict],
    userVerdict,
  };
}

async function resolveGameId(
  gameSlug: string,
  gameTitle?: string
): Promise<{ id: string } | { error: string }> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      error: 'Database admin client is unavailable. Check SUPABASE_SERVICE_ROLE_KEY.',
    };
  }

  const { data: existing, error: lookupError } = await admin
    .from('games')
    .select('id')
    .eq('slug', gameSlug)
    .maybeSingle();

  if (lookupError) return { error: lookupError.message };
  if (existing?.id) return { id: existing.id };

  if (!gameTitle) {
    return { error: 'Game record not found in Supabase.' };
  }

  const { data: created, error: insertError } = await admin
    .from('games')
    .insert({ slug: gameSlug, title: gameTitle })
    .select('id')
    .single();

  if (insertError || !created) {
    const { data: retry } = await admin
      .from('games')
      .select('id')
      .eq('slug', gameSlug)
      .maybeSingle();
    if (retry?.id) return { id: retry.id };
    return { error: insertError?.message || 'Unable to create game record.' };
  }

  return { id: created.id };
}

export async function getVerdictSummary(
  gameSlug: string,
  userId?: string | null
): Promise<VerdictSummary> {
  const emptyCounts: Record<GameVerdict, number> = {
    skip: 0,
    timepass: 0,
    go_for_it: 0,
    masterpiece: 0,
  };

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return buildVerdictSummary(emptyCounts, null);

    const { data: game } = await supabase
      .from('games')
      .select('id')
      .eq('slug', gameSlug)
      .maybeSingle();

    if (!game?.id) return buildVerdictSummary(emptyCounts, null);

    const { data: rows, error } = await supabase
      .from('game_verdicts')
      .select('user_id, verdict')
      .eq('game_id', game.id);

    if (error || !rows) return buildVerdictSummary(emptyCounts, null);

    let userVerdict: GameVerdict | null = null;
    for (const row of rows) {
      const v = row.verdict as GameVerdict;
      if (VERDICT_KEYS.includes(v)) {
        emptyCounts[v] += 1;
        if (userId && row.user_id === userId) {
          userVerdict = v;
        }
      }
    }

    return buildVerdictSummary(emptyCounts, userVerdict);
  }

  // Local / memory store fallback
  const store = await readStore();
  let userVerdict: GameVerdict | null = null;
  for (const entry of store.verdicts || []) {
    if (entry.gameSlug !== gameSlug) continue;
    if (VERDICT_KEYS.includes(entry.verdict)) {
      emptyCounts[entry.verdict] += 1;
      if (userId && entry.userId === userId) {
        userVerdict = entry.verdict;
      }
    }
  }
  return buildVerdictSummary(emptyCounts, userVerdict);
}

export async function upsertGameVerdict(input: {
  userId: string;
  gameSlug: string;
  gameTitle?: string;
  verdict: GameVerdict;
}): Promise<{ summary: VerdictSummary } | { error: string; status: number }> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { error: 'Supabase client unavailable.', status: 500 };
    }

    const gameRes = await resolveGameId(input.gameSlug, input.gameTitle);
    if ('error' in gameRes) {
      return { error: gameRes.error, status: 500 };
    }

    const { error } = await supabase
      .from('game_verdicts')
      .upsert(
        {
          user_id: input.userId,
          game_id: gameRes.id,
          verdict: input.verdict,
        },
        { onConflict: 'user_id,game_id' }
      );

    if (error) {
      return { error: error.message, status: 400 };
    }

    const summary = await getVerdictSummary(input.gameSlug, input.userId);
    return { summary };
  }

  await mutateStore((store) => {
    if (!store.verdicts) store.verdicts = [];
    const now = new Date().toISOString();
    const existing = store.verdicts.find(
      (v) => v.userId === input.userId && v.gameSlug === input.gameSlug
    );
    if (existing) {
      existing.verdict = input.verdict;
      existing.updatedAt = now;
    } else {
      store.verdicts.push({
        id: crypto.randomUUID(),
        userId: input.userId,
        gameSlug: input.gameSlug,
        verdict: input.verdict,
        createdAt: now,
        updatedAt: now,
      });
    }
  });

  const summary = await getVerdictSummary(input.gameSlug, input.userId);
  return { summary };
}

export async function deleteGameVerdict(input: {
  userId: string;
  gameSlug: string;
}): Promise<{ summary: VerdictSummary } | { error: string; status: number }> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { error: 'Supabase client unavailable.', status: 500 };
    }

    const { data: game } = await supabase
      .from('games')
      .select('id')
      .eq('slug', input.gameSlug)
      .maybeSingle();

    if (game?.id) {
      const { error } = await supabase
        .from('game_verdicts')
        .delete()
        .eq('user_id', input.userId)
        .eq('game_id', game.id);
      if (error) return { error: error.message, status: 400 };
    }

    const summary = await getVerdictSummary(input.gameSlug, input.userId);
    return { summary };
  }

  await mutateStore((store) => {
    if (!store.verdicts) return;
    store.verdicts = store.verdicts.filter(
      (v) => !(v.userId === input.userId && v.gameSlug === input.gameSlug)
    );
  });

  const summary = await getVerdictSummary(input.gameSlug, input.userId);
  return { summary };
}
