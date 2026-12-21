import Link from 'next/link';
import { Monitor, ArrowRight } from 'lucide-react';
import { getAllPlatforms } from '@/lib/db/catalog';
import { GameImage } from '@/components/game-image';
import { PageTransition } from '@/components/motion-primitives';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Platforms' };

export default async function PlatformsPage() {
  const platforms = await getAllPlatforms();

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-8">
        <div className="mb-10 border-b border-white/8 pb-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4A853]">
            Hardware & Ecosystems
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F2F3F5] sm:text-5xl">
            Supported Platforms
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A7B3] sm:text-[15px]">
            Verified platform availability directly synchronized from official store metadata.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {platforms.map((platform) => (
            <Link
              key={platform.slug}
              href={`/discover?platform=${encodeURIComponent(platform.slug)}`}
              className="group relative flex h-64 flex-col justify-end overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12151A] p-6 transition-all duration-300 hover:border-white/25"
            >
              <GameImage
                src={platform.heroImageUrl}
                fallbackSrc={platform.coverImageUrl}
                alt={platform.name}
                className="absolute inset-0"
                imgClassName="opacity-45 transition-all duration-700 group-hover:scale-105 group-hover:opacity-65"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/70 to-transparent" />
              <div className="relative z-10">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/50 text-[#D4A853] backdrop-blur-sm">
                  <Monitor className="h-5 w-5" />
                </div>
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#F2F3F5]">
                      {platform.name}
                    </h2>
                    <p className="mt-1 font-mono text-xs text-[#D4A853]">
                      {platform.count} verified titles
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#B5BBC6]">
                      {platform.description}
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-[#A1A7B3] transition-transform group-hover:translate-x-1 group-hover:text-[#D4A853]" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </PageTransition>
  );
}
