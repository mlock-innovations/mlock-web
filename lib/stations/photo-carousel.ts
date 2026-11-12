/** The photo after this one, wrapping back to the first. With one photo or none there is nowhere to go. */
export function nextPhotoIndex(current: number, count: number): number {
  if (count <= 1) return 0;
  return (current + 1) % count;
}

/** Which photo is showing, from how far the strip has been scrolled sideways. Always a valid index. */
export function photoIndexFromScroll(scrollLeft: number, width: number, count: number): number {
  if (count <= 0 || !Number.isFinite(scrollLeft) || !Number.isFinite(width) || width <= 0) return 0;
  const index = Math.round(scrollLeft / width);
  return Math.min(Math.max(index, 0), count - 1);
}
