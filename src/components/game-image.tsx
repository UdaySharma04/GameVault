'use client';

import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GameImageProps {
  src: string | null | undefined;
  fallbackSrc?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  label?: string;
}

/**
 * Resilient media wrapper with automatic secondary fallback and clean typographic state.
 * Uses native lazy decoding to keep high-res Steam CDN artwork crisp and zero-broken-image.
 */
export function GameImage({
  src,
  fallbackSrc,
  alt,
  className,
  imgClassName,
  priority = false,
  label,
}: GameImageProps) {
  const [currentSrc, setCurrentSrc] = useState(src || fallbackSrc || '');
  const [triedFallback, setTriedFallback] = useState(false);
  const [failed, setFailed] = useState(!src && !fallbackSrc);

  const handleError = () => {
    if (!triedFallback && fallbackSrc && fallbackSrc !== currentSrc) {
      setTriedFallback(true);
      setCurrentSrc(fallbackSrc);
      return;
    }
    setFailed(true);
  };

  if (failed || !currentSrc) {
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#191D24] to-[#0E1014] px-4 text-center',
          className
        )}
      >
        <Gamepad2 className="h-7 w-7 text-[#6C7280]/70" />
        <span className="line-clamp-2 font-display text-xs font-medium tracking-tight text-[#A1A7B3]">
          {label || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      onError={handleError}
      className={cn('h-full w-full object-cover', imgClassName, className)}
    />
  );
}
