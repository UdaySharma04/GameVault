'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Share2,
  Globe,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import type { CollectionEntry } from '@/lib/types';
import { GameImage } from '@/components/game-image';
import { useAuth, useToast } from '@/components/providers';

export function CollectionDetailClient({
  initialCollection,
}: {
  initialCollection: CollectionEntry;
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [col, setCol] = useState(initialCollection);
  const isOwner = user?.id === col.userId;

  const copyShareLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    toast('Collection link copied to clipboard.', 'success');
  };

  const toggleVisibility = async () => {
    const res = await fetch(`/api/collections/${col.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublic: !col.isPublic }),
    });
    if (res.ok) {
      setCol((prev) => ({ ...prev, isPublic: !prev.isPublic }));
      toast(`Collection is now ${!col.isPublic ? 'public' : 'private'}.`, 'success');
    }
  };

  const moveItem = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= col.items.length) return;
    const next = [...col.items];
    [next[index], next[target]] = [next[target], next[index]];
    setCol((prev) => ({ ...prev, items: next }));
    await fetch(`/api/collections/${col.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedGameSlugs: next.map((i) => i.gameSlug) }),
    });
    toast('Order saved.', 'info');
  };

  const removeItem = async (gameSlug: string) => {
    const res = await fetch(
      `/api/collections/${col.id}/items?gameSlug=${encodeURIComponent(gameSlug)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setCol((prev) => ({
        ...prev,
        items: prev.items.filter((i) => i.gameSlug !== gameSlug),
      }));
      toast('Removed game from collection.', 'info');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
      <Link
        href="/community"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A7B3] hover:text-[#D4A853]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Community
      </Link>

      <div className="surface-card mb-8 flex flex-col justify-between gap-6 rounded-3xl p-6 sm:flex-row sm:items-end sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {col.isPublic ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#6AB08A]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#6AB08A]">
                <Globe className="h-3 w-3" /> Public Collection
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D4A853]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#D4A853]">
                <Lock className="h-3 w-3" /> Private Collection
              </span>
            )}
            <span className="text-[#8C93A1]">
              Curated by{' '}
              <Link href={`/profile/${col.username}`} className="text-[#F2F3F5] hover:text-[#D4A853]">
                {col.displayName}
              </Link>
            </span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F6F8] sm:text-5xl">
            {col.title}
          </h1>
          {col.description && (
            <p className="mt-2 max-w-2xl text-sm text-[#B5BBC6] sm:text-base">{col.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyShareLink}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#F2F3F5] hover:border-[#D4A853]/50"
          >
            <Share2 className="h-3.5 w-3.5 text-[#D4A853]" />
            Share Link
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={toggleVisibility}
              className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#F2F3F5] hover:border-white/30"
            >
              Make {col.isPublic ? 'Private' : 'Public'}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {col.items.length === 0 ? (
          <div className="surface-card rounded-2xl p-12 text-center text-sm text-[#8C93A1]">
            No games in this collection yet. Visit any game page to add it here.
          </div>
        ) : (
          col.items.map((item, idx) => (
            <div
              key={item.gameSlug}
              className="surface-card flex items-center gap-4 rounded-2xl p-4"
            >
              <span className="w-7 shrink-0 text-center tabular-nums font-mono text-sm text-[#6C7280]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <Link
                href={`/games/${item.gameSlug}`}
                className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-[#1A1D24]"
              >
                <GameImage src={item.gameCover} alt={item.gameTitle || item.gameSlug} />
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/games/${item.gameSlug}`}
                  className="font-display text-base font-semibold text-[#F2F3F5] hover:text-[#D4A853]"
                >
                  {item.gameTitle || item.gameSlug}
                </Link>
                <p className="font-mono text-xs text-[#6C7280]">{item.gameYear || 'TBA'}</p>
                {item.note && <p className="mt-1 text-xs italic text-[#9CA3AF]">&ldquo;{item.note}&rdquo;</p>}
              </div>
              {isOwner && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label="Move up"
                    className="rounded-lg border border-white/10 p-1.5 text-[#A1A7B3] hover:text-[#F2F3F5] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === col.items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label="Move down"
                    className="rounded-lg border border-white/10 p-1.5 text-[#A1A7B3] hover:text-[#F2F3F5] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.gameSlug)}
                    aria-label="Remove game"
                    className="ml-1 rounded-lg border border-white/10 p-1.5 text-[#8C93A1] hover:text-[#C96A6A]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
