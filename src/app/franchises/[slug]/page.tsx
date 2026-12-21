import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Layers } from 'lucide-react';
import { getFranchiseBySlug } from '@/lib/db/catalog';
import { GameImage } from '@/components/game-image';
import { GameCard } from '@/components/game-card';

export const dynamic = 'force-dynamic';

export default async function FranchiseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const franchise = await getFranchiseBySlug(slug);
  if (!franchise) notFound();

  return (
    <div className="bg-[#090A0C]">
      <section className="relative overflow-hidden pt-28 pb-14">
        <div className="pointer-events-none absolute inset-0">
          <GameImage
            src={franchise.heroImageUrl}
            fallbackSrc={franchise.coverImageUrl}
            alt={franchise.name}
            priority
            imgClassName="opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/75 to-[#090A0C]/55" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <Link
            href="/franchises"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A7B3] hover:text-[#D4A853]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Franchises
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A853]/35 bg-[#D4A853]/12 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4A853]">
              <Layers className="h-3 w-3" />
              Franchise · Est. {franchise.foundedYear || '—'}
            </span>
            <span className="font-mono text-xs text-[#A1A7B3]">
              {franchise.gameCount} indexed titles
            </span>
          </div>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-[-0.03em] text-[#F5F6F8] sm:text-6xl">
            {franchise.name}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#C2C7D0] sm:text-base">
            {franchise.description}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="mb-6 font-display text-2xl font-semibold text-[#F2F3F5]">
          Chronological Lineup
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-6">
          {franchise.games.map((g, i) => (
            <GameCard key={g.slug} game={g} index={i} showReleaseBadge />
          ))}
        </div>
      </div>
    </div>
  );
}
