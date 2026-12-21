import Link from 'next/link';
import { Database } from 'lucide-react';
import { BrandLogo } from '@/components/brand-logo';

export function Footer({ mode }: { mode: 'local' | 'supabase' }) {
  return (
    <footer className="mt-24 border-t border-white/8 bg-[#07080A]">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <BrandLogo href="/" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#7E8594]">
              Every game, one universe. A curated encyclopedia, discovery platform, and personal gaming library built for players everywhere.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/8 bg-white/[0.03] px-3 py-1 font-mono text-[10px] text-[#8C93A1]">
              <Database className="h-3 w-3 text-[#D4A853]" />
              {mode === 'supabase'
                ? 'Connected to Supabase PostgreSQL'
                : 'Local Dev Mode · Live Steam Store API & CDN'}
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#6C7280]">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-[#A1A7B3]">
              <li><Link href="/discover" className="hover:text-[#F2F3F5]">Explore Games</Link></li>
              <li><Link href="/games" className="hover:text-[#F2F3F5]">Complete Archive</Link></li>
              <li><Link href="/genres" className="hover:text-[#F2F3F5]">Genres</Link></li>
              <li><Link href="/platforms" className="hover:text-[#F2F3F5]">Platforms</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#6C7280]">
              Account & Archive
            </h3>
            <ul className="space-y-2.5 text-sm text-[#A1A7B3]">
              <li><Link href="/franchises" className="hover:text-[#F2F3F5]">Franchises</Link></li>
              <li><Link href="/community" className="hover:text-[#F2F3F5]">Community Reviews</Link></li>
              <li><Link href="/library" className="hover:text-[#F2F3F5]">My Library</Link></li>
              <li><Link href="/settings" className="hover:text-[#F2F3F5]">Account Settings</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#6C7280]">
              Data Attribution
            </h3>
            <p className="text-xs leading-relaxed text-[#7E8594]">
              Game metadata, verified high-resolution covers, hero art, screenshots, and trailers are indexed via the official Steam Store API and CDN. Server-side adapters support RAWG and SteamGridDB enrichment.
            </p>
            <p className="mt-3 text-xs text-[#6C7280]">
              © {new Date().getFullYear()} GameVault. All game trademarks belong to their respective owners.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
