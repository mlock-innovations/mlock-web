'use client';

import { useEffect, useRef } from 'react';

interface LoadMoreSentinelProps {
  /** Watch only while there is more to load and nothing is loading or has just failed. */
  active: boolean;
  onVisible: () => void;
  /**
   * Changes whenever the list changes (for example its length). The browser only announces a change in what is
   * visible, so after a page arrives the marker must be watched again, or a still-visible end would stop loading.
   */
  resetKey: number;
}

/** An invisible marker at the end of a list. When it scrolls into view, the next page is asked for. */
export function LoadMoreSentinel({ active, onVisible, resetKey }: LoadMoreSentinelProps) {
  const markerRef = useRef<HTMLDivElement>(null);
  const onVisibleRef = useRef(onVisible);

  useEffect(() => {
    onVisibleRef.current = onVisible;
  });

  useEffect(() => {
    const marker = markerRef.current;
    if (!active || marker === null || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onVisibleRef.current();
      },
      { rootMargin: '200px' },
    );
    observer.observe(marker);
    return () => observer.disconnect();
  }, [active, resetKey]);

  return <div ref={markerRef} aria-hidden="true" className="h-px" />;
}
