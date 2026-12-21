import { NextResponse } from 'next/server';
import { computeAndSaveTrending } from '@/lib/db/trending';

export async function GET(request: Request) {
  const auth = request.headers.get('authorization');
  const secret = process.env.CRON_SECRET;
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const snapshot = await computeAndSaveTrending('cron_weekly');
  return NextResponse.json({
    periodLabel: snapshot.periodLabel,
    generatedAt: snapshot.generatedAt,
    count: snapshot.entries.length,
  });
}
