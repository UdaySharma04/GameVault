'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  value: number | null;
  onChange?: (score: number) => void;
  size?: 'sm' | 'md' | 'lg';
  readonly?: boolean;
  showValue?: boolean;
}

export function StarRating({
  value,
  onChange,
  size = 'md',
  readonly = false,
  showValue = false,
}: StarRatingProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const display = hovered ?? value ?? 0;

  const iconSize =
    size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-[18px] w-[18px]';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="inline-flex items-center gap-0.5"
        onMouseLeave={() => !readonly && setHovered(null)}
        role={readonly ? 'img' : 'radiogroup'}
        aria-label={`Rating: ${display.toFixed(1)} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const full = display >= star;
          const half = !full && display >= star - 0.5;
          return (
            <div key={star} className={cn('relative', iconSize)}>
              <Star
                className={cn(iconSize, 'text-[#3A404D] transition-colors')}
                strokeWidth={1.6}
              />
              {(full || half) && (
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ width: full ? '100%' : '50%' }}
                >
                  <Star
                    className={cn(iconSize, 'fill-[#D4A853] text-[#D4A853]')}
                    strokeWidth={1.6}
                  />
                </div>
              )}
              {!readonly && (
                <>
                  <button
                    type="button"
                    aria-label={`Rate ${star - 0.5} stars`}
                    className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
                    onMouseEnter={() => setHovered(star - 0.5)}
                    onClick={() => onChange?.(star - 0.5)}
                  />
                  <button
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
                    onMouseEnter={() => setHovered(star)}
                    onClick={() => onChange?.(star)}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
      {showValue && (
        <span className="tabular-nums font-mono text-xs font-medium text-[#D4A853]">
          {display > 0 ? display.toFixed(1) : '—'}
        </span>
      )}
    </div>
  );
}
