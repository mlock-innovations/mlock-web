import type { LockerDetail } from './parse-locker-detail';

/** What to call the locker on the screen: its name, else its number. Null when it is not loaded or has neither. */
export function lockerTitle(locker: LockerDetail | undefined): string | null {
  if (locker === undefined) return null;
  if (locker.displayName !== '') return locker.displayName;
  return locker.lockerNumber !== '' ? locker.lockerNumber : null;
}

/**
 * The grey line under a timeline event: date, time and who did it ("system", "door sensor"). Same shape as
 * the phone app. A timestamp that cannot be read is left out, never shown as "Invalid Date".
 */
export function eventMetaLine(createdAt: string, triggeredBy: string, locale: string): string {
  const parts: string[] = [];
  const date = new Date(createdAt);
  if (createdAt !== '' && !Number.isNaN(date.getTime())) {
    parts.push(date.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' }));
    parts.push(date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
  }
  const who = triggeredBy.replace(/_/g, ' ');
  if (who !== '') parts.push(who);
  return parts.join(' · ');
}
