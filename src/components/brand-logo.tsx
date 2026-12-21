import Link from 'next/link';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  href?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showWordmark?: boolean;
}

export function BrandLogo({
  href = '/',
  size = 'md',
  className,
  showWordmark = true,
}: BrandLogoProps) {
  const iconBox =
    size === 'lg'
      ? 'h-11 w-11 rounded-xl'
      : size === 'sm'
        ? 'h-7 w-7 rounded-lg'
        : 'h-8 w-8 rounded-lg';
  const svgSize = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const textSize =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-[18px]';

  const inner = (
    <span className={cn('group inline-flex shrink-0 items-center gap-2.5', className)}>
      <span
        className={cn(
          'relative flex items-center justify-center border border-[#D4A853]/45 bg-gradient-to-br from-[#D4A853]/22 via-[#D4A853]/10 to-[#090A0C] shadow-[0_0_24px_-6px_rgba(212,168,83,0.45)] transition-all duration-300 group-hover:border-[#D4A853]/75 group-hover:shadow-[0_0_28px_-4px_rgba(212,168,83,0.65)]',
          iconBox
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className={cn('text-[#D4A853] transition-transform duration-300 group-hover:scale-105', svgSize)}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Minimal vault shield / prism mark */}
          <path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z" />
          <path d="M12 7.5v9" />
          <path d="M8.2 10.2L12 12.5l3.8-2.3" />
          <circle cx="12" cy="12.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={cn(
            'font-display font-semibold tracking-[-0.03em] text-[#F5F6F8]',
            textSize
          )}
        >
          Game<span className="text-[#D4A853]">Vault</span>
        </span>
      )}
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="inline-flex shrink-0 focus:outline-none">
      {inner}
    </Link>
  );
}
