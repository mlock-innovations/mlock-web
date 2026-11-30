// What the web app needs to know about the booking that is running right now. The rules follow the phone
// app's ActiveBookingScreen and banner, so both show the same thing.

export interface ActiveBookingResponse {
  id: string;
  invoice_number: string;
  status: string;
  scheduled_end: string;
  actual_start: string | null;
  duration_minutes: number;
  /** The server's clock when it answered. Used to correct for a wrong clock on this device. */
  server_time?: string | null;
}

export interface ActiveBookingSummary {
  id: string;
  reference: string;
  /** When the booked time runs out, as milliseconds since 1970. */
  expiresAtMs: number;
  /** Server clock minus this device's clock at the moment of the answer; 0 when the server sent no time. */
  serverOffsetMs: number;
}

export type BannerLevel = 'normal' | 'expiringSoon' | 'urgent';

const EXPIRING_SOON_SECONDS = 1800;
const URGENT_SECONDS = 600;

/**
 * Turns the server's answer into what the banner needs. A booking that is still waiting for payment is
 * not an active booking: showing it would count down towards a start time that has not happened.
 */
export function summariseActiveBooking(
  booking: ActiveBookingResponse | null,
  nowMs: number,
): ActiveBookingSummary | null {
  if (!booking || booking.status === 'pending') return null;

  const startedMs = booking.actual_start ? Date.parse(booking.actual_start) : Number.NaN;
  const expiresAtMs = Number.isNaN(startedMs)
    ? Date.parse(booking.scheduled_end)
    : startedMs + booking.duration_minutes * 60_000;
  if (Number.isNaN(expiresAtMs)) return null;

  const serverMs = booking.server_time ? Date.parse(booking.server_time) : Number.NaN;
  return {
    id: booking.id,
    reference: booking.invoice_number,
    expiresAtMs,
    serverOffsetMs: Number.isNaN(serverMs) ? 0 : serverMs - nowMs,
  };
}

/** Whole seconds until the booking ends, measured on the server's clock. Negative once it is over. */
export function remainingSecondsAt(summary: ActiveBookingSummary, nowMs: number): number {
  return Math.floor((summary.expiresAtMs - (nowMs + summary.serverOffsetMs)) / 1000);
}

/** The banner turns amber with 30 minutes left and red (and pulses) with 10 minutes left. */
export function bannerLevel(remainingSeconds: number): BannerLevel {
  if (remainingSeconds <= URGENT_SECONDS) return 'urgent';
  if (remainingSeconds <= EXPIRING_SOON_SECONDS) return 'expiringSoon';
  return 'normal';
}

/** HH:MM:SS of the size of the number; the caller adds a plus sign for overtime. */
export function formatClock(seconds: number): string {
  const absolute = Math.abs(seconds);
  const hours = Math.floor(absolute / 3600);
  const minutes = Math.floor((absolute % 3600) / 60);
  const rest = absolute % 60;
  return [hours, minutes, rest].map((part) => String(part).padStart(2, '0')).join(':');
}
