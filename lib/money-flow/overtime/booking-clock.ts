const DEFAULT_FREE_MINUTES = 5;

/** When a booking ends: its real start plus its length, or the scheduled end when it has not started. Null when unreadable. */
export function bookingEndMs(booking: {
  readonly actualStart: string | null;
  readonly scheduledEnd: string;
  readonly durationMinutes: number;
}): number | null {
  const end =
    booking.actualStart !== null
      ? Date.parse(booking.actualStart) + booking.durationMinutes * 60_000
      : Date.parse(booking.scheduledEnd);
  return Number.isFinite(end) ? end : null;
}

/**
 * How far the server's clock is ahead of this device's clock, in milliseconds, worked out when a booking is
 * fetched. 0 when the server gave no readable time. Adding it to the device clock gives server time, so the
 * door-close countdown is right even when the device clock is wrong.
 */
export function serverOffsetMs(serverTime: string | null | undefined, deviceNowMs: number): number {
  if (typeof serverTime !== 'string') return 0;
  const serverMs = Date.parse(serverTime);
  return Number.isFinite(serverMs) ? serverMs - deviceNowMs : 0;
}

/** The booking countdown: time left (or overtime when negative) as hh:mm:ss. */
export function formatCountdown(ms: number): { text: string; isOvertime: boolean } {
  const isOvertime = ms < 0;
  const totalSeconds = Math.floor(Math.abs(ms) / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return { text: `${pad(h)}:${pad(m)}:${pad(s)}`, isOvertime };
}

/** Whole seconds as mm:ss. Minutes may pass 59, for example 75:10. Never negative. */
export function formatMinSec(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

export interface HeroInput {
  /** Milliseconds until the booking ends (negative once over), or null when its end is unreadable. */
  readonly timeLeftMs: number | null;
  /** When checkout was asked for, or null when it has not been. */
  readonly checkoutRequestedAt: string | null;
  /** Free minutes to close the door after checkout. The server's value; 5 when it gave none. */
  readonly freeMinutes: number | null | undefined;
  /** From `serverOffsetMs`. */
  readonly serverOffset: number;
  readonly nowMs: number;
  /** Whether the door is open right now. */
  readonly doorOpen: boolean;
}

export type Hero =
  | { readonly kind: 'countdown'; readonly tone: 'normal' | 'overtime'; readonly value: string; readonly label: null; readonly note: null; readonly compactLabel: null }
  | { readonly kind: 'free-time'; readonly tone: 'warning'; readonly value: string; readonly label: string; readonly note: string; readonly compactLabel: string }
  | { readonly kind: 'extra-time'; readonly tone: 'overtime'; readonly value: string; readonly label: string; readonly note: string; readonly compactLabel: string };

/**
 * The big number on the active-booking screen. Before checkout it is the booking's own countdown (with a plus
 * sign once over time). After checkout the booked time no longer matters; what matters is the door: the free
 * time left to close it, then the extra time since that ran out, charged per minute.
 *
 * A checkout time that cannot be read is shown as the free-time stage with "--:--", never as a made-up number.
 */
export function bookingHero(input: HeroInput): Hero {
  if (input.checkoutRequestedAt === null || input.checkoutRequestedAt === '') {
    const { text, isOvertime } = formatCountdown(input.timeLeftMs ?? 0);
    return {
      kind: 'countdown',
      tone: isOvertime ? 'overtime' : 'normal',
      value: `${isOvertime ? '+' : ''}${text}`,
      label: null,
      note: null,
      compactLabel: null,
    };
  }

  const free =
    typeof input.freeMinutes === 'number' && Number.isFinite(input.freeMinutes) && input.freeMinutes >= 0
      ? input.freeMinutes
      : DEFAULT_FREE_MINUTES;
  const requestedMs = Date.parse(input.checkoutRequestedAt);
  const doorNote = input.doorOpen
    ? 'Take your belongings, then close the door.'
    : 'Open the door, take your belongings, then close it.';

  if (!Number.isFinite(requestedMs)) {
    return { kind: 'free-time', tone: 'warning', value: '--:--', label: 'Free time to close the door', note: doorNote, compactLabel: 'Close the door' };
  }

  const freeLeftMs = requestedMs + free * 60_000 - (input.nowMs + input.serverOffset);
  if (freeLeftMs <= 0) {
    return {
      kind: 'extra-time',
      tone: 'overtime',
      value: `+${formatMinSec(Math.floor(-freeLeftMs / 1000))}`,
      label: 'Extra time',
      note: 'Charged per minute until the door is closed (up to 1 hour).',
      compactLabel: 'Close door now',
    };
  }
  const freeLeftSecs = Math.ceil(freeLeftMs / 1000);
  return {
    kind: 'free-time',
    tone: 'warning',
    value: formatMinSec(freeLeftSecs),
    label: 'Free time to close the door',
    note: doorNote,
    compactLabel: `Close door · ${Math.floor(freeLeftSecs / 60)}:${String(freeLeftSecs % 60).padStart(2, '0')}`,
  };
}
