import { NextResponse } from 'next/server';
import { runCatalogSyncJob } from '@/lib/db/trending';

export async function GET(request: Request) {
  const auth = request.headers.get('authorization');
  const secret = process.env.CRON_SECRET;
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const job = await runCatalogSyncJob('daily_catalog_sync', 'cron');
  return NextResponse.json({ job });
}
