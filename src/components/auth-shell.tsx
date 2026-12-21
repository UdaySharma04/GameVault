import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand-logo';
import { GameImage } from '@/components/game-image';

const AUTH_BG =
  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/library_hero.jpg';

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090A0C] px-4 pt-24 pb-16 sm:px-6">
      <div className="pointer-events-none absolute inset-0">
        <GameImage
          src={AUTH_BG}
          alt="GameVault backdrop"
          priority
          imgClassName="opacity-25 object-cover object-center scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090A0C]/80 via-[#090A0C]/75 to-[#090A0C]" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 55% 45% at 50% 35%, rgba(212,168,83,0.12), transparent 70%)',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#111317]/92 p-6 shadow-2xl shadow-black/80 backdrop-blur-xl sm:p-8">
        <div className="mb-6 flex flex-col items-start">
          <BrandLogo href="/" size="sm" className="mb-5" />
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4A853]">
            {eyebrow}
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-[-0.025em] text-[#F5F6F8] sm:text-[28px]">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[#A1A7B3]">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
