import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import {
  deleteGameVerdict,
  getVerdictSummary,
  upsertGameVerdict,
} from '@/lib/db/verdicts';

const verdictSchema = z.object({
  gameSlug: z.string().min(1),
  gameTitle: z.string().optional(),
  verdict: z.enum(['skip', 'timepass', 'go_for_it', 'masterpiece']),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const gameSlug = searchParams.get('gameSlug')?.trim();
  if (!gameSlug) {
    return NextResponse.json({ error: 'Missing gameSlug parameter.' }, { status: 400 });
  }
  const user = await getCurrentUser();
  const summary = await getVerdictSummary(gameSlug, user?.id);
  return NextResponse.json({ summary });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to cast your verdict.' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = verdictSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid verdict selection.' }, { status: 400 });
    }
    const result = await upsertGameVerdict({
      userId: user.id,
      gameSlug: parsed.data.gameSlug,
      gameTitle: parsed.data.gameTitle,
      verdict: parsed.data.verdict,
    });
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ summary: result.summary });
  } catch {
    return NextResponse.json({ error: 'Unable to save your verdict.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const gameSlug = searchParams.get('gameSlug')?.trim();
  if (!gameSlug) {
    return NextResponse.json({ error: 'Missing gameSlug parameter.' }, { status: 400 });
  }
  const result = await deleteGameVerdict({ userId: user.id, gameSlug });
  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ summary: result.summary });
}
