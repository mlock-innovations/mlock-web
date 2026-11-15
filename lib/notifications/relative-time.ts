/**
 * How long ago something happened, as a kind and a number, so the screen can turn it into dictionary text
 * ("5m ago", "2h ago") in any language. From a week on it hands back the time itself so a date can be written.
 */
export type RelativeTime =
  | { readonly kind: 'just-now' }
  | { readonly kind: 'minutes'; readonly n: number }
  | { readonly kind: 'hours'; readonly n: number }
  | { readonly kind: 'days'; readonly n: number }
  | { readonly kind: 'date'; readonly iso: string }
  | { readonly kind: 'unknown' };

const MS_PER_MINUTE = 60_000;

/**
 * Same steps as the phone app: under a minute is "just now", then whole minutes, whole hours and whole days
 * (rounded down), and from 7 days on a date. A time slightly in the future (a clock a little off) is "just
 * now", never a negative number. A time that cannot be read is "unknown". `now` can be given for tests.
 */
export function relativeTime(iso: string, now: Date = new Date()): RelativeTime {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return { kind: 'unknown' };

  const minutes = Math.floor((now.getTime() - then) / MS_PER_MINUTE);
  if (minutes < 1) return { kind: 'just-now' };
  if (minutes < 60) return { kind: 'minutes', n: minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { kind: 'hours', n: hours };
  const days = Math.floor(hours / 24);
  if (days < 7) return { kind: 'days', n: days };
  return { kind: 'date', iso };
}
