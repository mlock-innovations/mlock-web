'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cssImageUrl } from '@/lib/stations/css-image-url';
import { nextPhotoIndex, photoIndexFromScroll } from '@/lib/stations/photo-carousel';
import type { StationPhoto } from '@/lib/stations/types';
import { cn } from '@/lib/utils';

const AUTO_SLIDE_MS = 3000;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * The station photos, one at a time, swipeable, sliding by themselves every 3 seconds (unless the person asked
 * their device to reduce motion). The dots show which photo is in view.
 */
export function PhotoCarousel({ photos }: { photos: readonly StationPhoto[] }) {
  const { t } = useTranslation();
  const trackRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const count = photos.length;

  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (track === null) return;
    const index = photoIndexFromScroll(track.scrollLeft, track.clientWidth, count);
    activeRef.current = index;
    setActive(index);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || prefersReducedMotion()) return undefined;
    const timer = setInterval(() => {
      const track = trackRef.current;
      if (track === null) return;
      track.scrollTo({ left: nextPhotoIndex(activeRef.current, count) * track.clientWidth, behavior: 'smooth' });
    }, AUTO_SLIDE_MS);
    return () => clearInterval(timer);
  }, [count]);

  return (
    <div className="relative h-[260px] w-full">
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((photo, index) => {
          const image = cssImageUrl(photo.url);
          return (
            <div
              key={photo.id}
              role="img"
              aria-label={t('station.photoAlt', { number: index + 1, total: count })}
              className="h-full w-full shrink-0 snap-center bg-slate-900 bg-cover bg-center"
              style={image === null ? undefined : { backgroundImage: image }}
            />
          );
        })}
      </div>
      {count > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
          {photos.map((photo, index) => (
            <span
              key={photo.id}
              className={cn('h-1.5 rounded-full', index === active ? 'w-[18px] bg-white' : 'w-1.5 bg-white/50')}
            />
          ))}
        </div>
      )}
    </div>
  );
}
