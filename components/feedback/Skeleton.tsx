'use client';

import { cn } from '@/lib/utils';

const PULSE_MS = 1600;

interface SkeletonProps {
  /** A number means pixels; a string such as "60%" is used as written. */
  width?: number | string;
  height: number;
  radius?: number;
  className?: string;
}

// Every skeleton reads the same clock when it appears and starts its pulse part-way through the
// cycle, so all the grey blocks on a screen fade in and out together instead of at random.
function syncPulse(element: HTMLDivElement | null): void {
  if (!element) return;
  element.style.setProperty('--skeleton-delay', `-${performance.now() % PULSE_MS}ms`);
}

// A flat grey placeholder block shown while real content is loading.
export function Skeleton({ width = '100%', height, radius = 8, className }: SkeletonProps) {
  return (
    <div
      ref={syncPulse}
      aria-hidden="true"
      className={cn('skeleton-pulse bg-skeleton', className)}
      style={{ width, height, borderRadius: radius }}
    />
  );
}
