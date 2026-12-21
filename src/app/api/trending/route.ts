import { NextResponse } from 'next/server';
import { getWeeklyTrending } from '@/lib/db/trending';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(20, Math.max(1, Number(searchParams.get('limit') || 12)));
  const data = await getWeeklyTrending(limit);
  return NextResponse.json(data);
}
