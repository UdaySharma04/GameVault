import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { mutateStore } from '@/lib/db/store';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to like collections.' }, { status: 401 });
  const { id } = await context.params;
  const result = await mutateStore((store) => {
    const col = store.collections.find((c) => c.id === id);
    if (!col) return null;
    const idx = store.collectionLikes.findIndex(
      (l) => l.userId === user.id && l.collectionId === id
    );
    let liked = false;
    if (idx >= 0) {
      store.collectionLikes.splice(idx, 1);
      col.likesCount = Math.max(0, col.likesCount - 1);
    } else {
      store.collectionLikes.push({ userId: user.id, collectionId: id });
      col.likesCount += 1;
      liked = true;
    }
    return { liked, likesCount: col.likesCount };
  });
  if (!result) return NextResponse.json({ error: 'Collection not found.' }, { status: 404 });
  return NextResponse.json(result);
}
