import Link from 'next/link';
import { Layers, ArrowRight } from 'lucide-react';
import { getAllFranchises } from '@/lib/db/catalog';
import { GameImage } from '@/components/game-image';
import { PageTransition } from '@/components/motion-primitives';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Franchises' };

export default async function FranchisesPage() {
  const franchises = await getAllFranchises();

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
        <div className="mb-10 border-b border-white/8 pb-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4A853]">
            Sagas & Universe Maps
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F2F3F5] sm:text-5xl">
            Franchises
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A7B3] sm:text-[15px]">
            Dive into gaming’s most celebrated series in chronological order, connecting sequels, prequels, expansions, and remakes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {franchises.map((f) => (
            <Link
              key={f.slug}
              href={`/franchises/${f.slug}`}
              className="surface-card group flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:border-white/25"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#16191F]">
                <GameImage
                  src={f.heroImageUrl}
                  fallbackSrc={f.coverImageUrl}
                  alt={f.name}
                  imgClassName="transition-transform duration-700 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#12151A] via-[#12151A]/30 to-transparent" />
                <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-md bg-black/75 px-2.5 py-1 font-mono text-[10px] text-[#E5E7EB] backdrop-blur-sm">
                  <Layers className="h-3 w-3 text-[#D4A853]" />
                  {f.gameCount} {f.gameCount === 1 ? 'entry' : 'entries'}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5 pt-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6C7280]">
                  Founded {f.foundedYear || '—'}
                </span>
                <h2 className="mt-1 font-display text-xl font-semibold text-[#F2F3F5] transition-colors group-hover:text-[#D4A853]">
                  {f.name}
                </h2>
                <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-[#9CA3AF]">
                  {f.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs font-medium text-[#D4A853]">
                  <span>Explore timeline</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </PageTransition>
  );
}
