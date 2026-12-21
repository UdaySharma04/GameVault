import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getAllGenres } from '@/lib/db/catalog';
import { GameImage } from '@/components/game-image';
import { PageTransition } from '@/components/motion-primitives';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Genres' };

export default async function GenresPage() {
  const genres = await getAllGenres();

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
        <div className="mb-10 border-b border-white/8 pb-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4A853]">
            Taxonomies
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F2F3F5] sm:text-5xl">
            Browse by Genre
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A7B3] sm:text-[15px]">
            Explore interactive worlds organized by core design language, atmosphere, and mechanical craft.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {genres.map((genre) => (
            <Link
              key={genre.slug}
              href={`/discover?genre=${encodeURIComponent(genre.slug)}`}
              className="group relative flex h-56 flex-col justify-end overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12151A] p-6 transition-all duration-300 hover:border-white/25"
            >
              <GameImage
                src={genre.heroImageUrl}
                fallbackSrc={genre.coverImageUrl}
                alt={genre.name}
                className="absolute inset-0"
                imgClassName="opacity-55 transition-all duration-700 group-hover:scale-105 group-hover:opacity-75"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/65 to-transparent" />
              <div className="relative z-10 flex items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4A853]">
                    {genre.count} {genre.count === 1 ? 'game' : 'games'}
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[#F2F3F5]">
                    {genre.name}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#C2C7D0]">
                    {genre.description}
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/40 text-[#F2F3F5] transition-colors group-hover:border-[#D4A853] group-hover:bg-[#D4A853] group-hover:text-[#090A0C]">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </PageTransition>
  );
}
