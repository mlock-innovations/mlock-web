/** The two resting heights of the bottom sheet, as a share of the space it sits in. Same as the phone app. */
export const COLLAPSED_FRACTION = 0.4;
export const EXPANDED_FRACTION = 0.65;
/** Dragging faster than this (pixels per second) counts as a flick and decides the direction by itself. */
export const FLICK_PX_PER_SEC = 600;

export type SheetSnap = 'collapsed' | 'expanded';

function usable(containerPx: number): boolean {
  return Number.isFinite(containerPx) && containerPx > 0;
}

/** The two resting heights in whole pixels. Zeros while the space is not measured yet. */
export function snapHeights(containerPx: number): { readonly collapsed: number; readonly expanded: number } {
  if (!usable(containerPx)) return { collapsed: 0, expanded: 0 };
  return { collapsed: Math.round(containerPx * COLLAPSED_FRACTION), expanded: Math.round(containerPx * EXPANDED_FRACTION) };
}

/** Keeps a dragged height between the two resting heights (the sheet has no over-drag). */
export function clampSheetHeight(heightPx: number, containerPx: number): number {
  const { collapsed, expanded } = snapHeights(containerPx);
  if (!Number.isFinite(heightPx)) return collapsed;
  return Math.min(expanded, Math.max(collapsed, heightPx));
}

/**
 * Where the sheet rests after the finger lets go. A quick flick decides by direction (`velocityPxPerSec` is
 * positive while the sheet is growing, i.e. dragging up); otherwise the nearer height wins, and exactly halfway
 * rests collapsed.
 */
export function settleSheet(heightPx: number, containerPx: number, velocityPxPerSec: number): SheetSnap {
  if (!usable(containerPx)) return 'collapsed';
  if (Number.isFinite(velocityPxPerSec)) {
    if (velocityPxPerSec >= FLICK_PX_PER_SEC) return 'expanded';
    if (velocityPxPerSec <= -FLICK_PX_PER_SEC) return 'collapsed';
  }
  const { collapsed, expanded } = snapHeights(containerPx);
  return heightPx > (collapsed + expanded) / 2 ? 'expanded' : 'collapsed';
}

export function toggleSnap(snap: SheetSnap): SheetSnap {
  return snap === 'collapsed' ? 'expanded' : 'collapsed';
}
