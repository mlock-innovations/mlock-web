import { useSyncExternalStore } from 'react';

/** Screens this wide (pixels) have room for the booking details as a side panel instead of a bottom sheet. */
export const WIDE_PANEL_QUERY = '(min-width: 1280px)';
/** Width of that side panel, in pixels. The map takes the rest. */
export const WIDE_PANEL_WIDTH_PX = 420;

/**
 * True while the browser window matches the given media query. On the server (and during the first render
 * in the browser) it answers false, so the phone layout is the starting point and wide screens switch over
 * right after loading.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
