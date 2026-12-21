import { NextResponse } from 'next/server';
import { getAuthMode, getCurrentUser } from '@/lib/auth';
import { getStorageBackend, readStore } from '@/lib/db/store';

export async function GET() {
  const user = await getCurrentUser();
  const storage = getStorageBackend();
  if (!user) {
    return NextResponse.json({ user: null, mode: getAuthMode(), storage });
  }
  const store = await readStore();
  const library = store.library.filter((l) => l.userId === user.id);
  const ratings = store.ratings.filter((r) => r.userId === user.id);
  const collections = store.collections.filter((c) => c.userId === user.id);
  return NextResponse.json({
    user,
    mode: getAuthMode(),
    storage,
    summary: {
      libraryCount: library.length,
      ratingsCount: ratings.length,
      collectionsCount: collections.length,
    },
  });
}
