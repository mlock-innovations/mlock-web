/** The most the Alerts badge shows as a plain number; above this it shows "9+" (same as the phone app). */
const MAX_PLAIN_COUNT = 9;

/**
 * The text inside the red Alerts badge, or null when no badge should be drawn: nothing unread, a count that is
 * not known yet, or one that makes no sense.
 */
export function unreadBadgeText(count: number | undefined): string | null {
  if (count === undefined || !Number.isFinite(count) || count < 1) return null;
  return count > MAX_PLAIN_COUNT ? `${MAX_PLAIN_COUNT}+` : String(count);
}
