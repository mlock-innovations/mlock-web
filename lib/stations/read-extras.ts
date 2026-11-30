/** A real number or nothing. For display-only fields such as map coordinates and locker sizes. */
export function readFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Text, or a number written as text (a postcode may arrive either way), or empty text. */
export function readTextOrNumber(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}
