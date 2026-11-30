/** Scrolling this many pixels takes the top block from full size to its compact row. Same as the phone app. */
export const COLLAPSE_DISTANCE_PX = 60;
/** Height of the compact row once fully shown. Same as the phone app. */
export const COMPACT_ROW_PX = 78;

/** How far the top block has shrunk for a given scroll position: 0 (full size) to 1 (compact). */
export function collapseProgress(scrollTop: number): number {
  if (!Number.isFinite(scrollTop)) return 0;
  return Math.min(1, Math.max(0, scrollTop / COLLAPSE_DISTANCE_PX));
}

/**
 * Style for the full block (timer, chips, door button, details card). `naturalPx` is its measured height.
 * While that is not known the block is never clipped, so nothing is cut off by a guess.
 */
export function bigBlockStyle(
  progress: number,
  naturalPx: number,
): { readonly opacity: number; readonly maxHeight: number | undefined; readonly marginBottom: number } {
  const known = Number.isFinite(naturalPx) && naturalPx > 0;
  return {
    opacity: 1 - progress,
    maxHeight: known && progress > 0 ? naturalPx * (1 - progress) : undefined,
    marginBottom: 4 * (1 - progress),
  };
}

/** Style for the compact row: invisible and flat at rest, full height and visible when collapsed. */
export function compactRowStyle(progress: number): { readonly opacity: number; readonly height: number } {
  return { opacity: progress, height: COMPACT_ROW_PX * progress };
}
