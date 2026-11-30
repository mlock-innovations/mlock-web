'use client';

import { useEffect, useState } from 'react';

/**
 * Tells whether an element has scrolled out of sight. Give the returned function to the element as its `ref`.
 * It is a function (not a plain ref) so it still works when the element appears later, for example after a page
 * has finished loading. `topOffsetPx` counts the element as out of sight a little before it has fully left the
 * top of the screen.
 */
export function useOutOfView<T extends Element>(topOffsetPx: number = 0): [(node: T | null) => void, boolean] {
  const [element, setElement] = useState<T | null>(null);
  const [outOfView, setOutOfView] = useState(false);
  useEffect(() => {
    if (element === null || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setOutOfView(entry !== undefined && !entry.isIntersecting),
      { rootMargin: `-${topOffsetPx}px 0px 0px 0px`, threshold: 0 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, topOffsetPx]);
  return [setElement, outOfView];
}
