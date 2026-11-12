import { invalidResponse, isPaise, isRecord } from '@/lib/money-flow/read-helpers';
import type { BookingEvent } from './types';

export const OVERTIME_PAID_EVENT = 'overtime_payment_succeeded';

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

/** One event, or null when it lacks what is needed to place it on the timeline (an id, a kind, a readable time). */
function parseEvent(raw: unknown): BookingEvent | null {
  if (!isRecord(raw)) return null;
  const id = raw['id'];
  const eventType = raw['event_type'];
  const createdAt = raw['created_at'];
  if (typeof id !== 'string' || id === '' || typeof eventType !== 'string' || eventType === '') return null;
  if (typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt))) return null;
  return {
    id,
    eventType,
    fromStatus: textOrNull(raw['from_status']),
    toStatus: textOrNull(raw['to_status']),
    triggeredBy: typeof raw['triggered_by'] === 'string' ? raw['triggered_by'] : '',
    metadata: isRecord(raw['metadata']) ? raw['metadata'] : null,
    createdAt,
  };
}

/**
 * Reads the events from the server's answer for one booking ({ booking, events }). The timeline is for looking
 * at, so one event that cannot be placed is left out and the rest are kept; an answer with no list of events at
 * all is refused. The server's order is kept.
 */
export function parseBookingEvents(data: unknown): readonly BookingEvent[] {
  const events = isRecord(data) ? data['events'] : null;
  if (!Array.isArray(events)) throw invalidResponse();
  return events.flatMap((raw): BookingEvent[] => {
    const event = parseEvent(raw);
    return event === null ? [] : [event];
  });
}

/**
 * What was paid for extra time, taken from the overtime payment event. 0 when there is none or when its amount
 * is not a whole number of paise: the receipt then shows no overtime line rather than a made-up one.
 */
export function overtimePaidPaise(events: readonly BookingEvent[]): number {
  const paid = events.find((event) => event.eventType === OVERTIME_PAID_EVENT);
  const amount = paid?.metadata?.['amount_paise'];
  return isPaise(amount) ? amount : 0;
}
