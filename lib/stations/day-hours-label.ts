/** How `readWeeklyHours` writes a day that is open from midnight to 23:59. */
export const ALL_DAY_RANGE = '00:00 – 23:59';

export type DayHoursLabel =
  | { readonly kind: 'closed' }
  | { readonly kind: 'all-day' }
  | { readonly kind: 'range'; readonly text: string };

/** What the Operating Hours card shows for one day: Closed, 24 hours, or the opening and closing times. */
export function dayHoursLabel(hours: string | null): DayHoursLabel {
  if (hours === null) return { kind: 'closed' };
  if (hours === ALL_DAY_RANGE) return { kind: 'all-day' };
  return { kind: 'range', text: hours };
}
