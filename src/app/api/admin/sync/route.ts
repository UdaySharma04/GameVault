import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { runCatalogSyncJob } from '@/lib/db/trending';

export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const job = await runCatalogSyncJob('manual_sync', user.username);
  return NextResponse.json({ job });
}
