import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import type { BookingGate } from '@/lib/money-flow/booking-gates/booking-gate';
import { gateMessage } from '@/lib/money-flow/booking-gates/gate-messages';

const gates: readonly BookingGate[] = [
  { kind: 'maintenance' },
  { kind: 'inactive' },
  { kind: 'closed' },
  { kind: 'active-booking' },
  { kind: 'pending-due' },
  { kind: 'unverified' },
];

/** Reads a text such as "bookingGate.closedTitle" out of a language file, or nothing when it is not there. */
function lookup(tree: unknown, key: string): string | undefined {
  let node: unknown = tree;
  for (const part of key.split('.')) {
    if (typeof node === 'object' && node) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof node === 'string' ? node : undefined;
}

function english(key: string | null | undefined): string | undefined {
  return key === null || key === undefined ? undefined : lookup(en, key);
}

describe('gateMessage', () => {
  it('has no message when booking may go ahead', () => {
    expect(gateMessage({ kind: 'ok' })).toBeNull();
  });

  it.each(gates.map((g) => [g.kind, g] as const))('points %s at texts that exist in English and Hindi', (_kind, gate) => {
    const message = gateMessage(gate);
    expect(message).not.toBeNull();
    const keys = [message?.titleKey, message?.messageKey, message?.actionLabelKey].filter((key): key is string => typeof key === 'string');
    expect(keys.length).toBeGreaterThanOrEqual(2);
    for (const key of keys) {
      expect(lookup(en, key)?.length ?? 0).toBeGreaterThan(0);
      expect(lookup(hi, key)?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it('words each reason exactly as the phone app does', () => {
    expect(english(gateMessage({ kind: 'maintenance' })?.titleKey)).toBe('Under Maintenance');
    expect(english(gateMessage({ kind: 'maintenance' })?.messageKey)).toBe(
      'This station is temporarily under maintenance and not available for booking right now.',
    );
    expect(english(gateMessage({ kind: 'inactive' })?.titleKey)).toBe('Station Unavailable');
    expect(english(gateMessage({ kind: 'inactive' })?.messageKey)).toBe(
      'This station is temporarily unavailable for booking. Please check back later.',
    );
    expect(english(gateMessage({ kind: 'closed' })?.titleKey)).toBe('Station Closed');
    expect(english(gateMessage({ kind: 'closed' })?.messageKey)).toBe(
      'This station is currently closed. Please check its operating hours and try again later.',
    );
    expect(english(gateMessage({ kind: 'active-booking' })?.titleKey)).toBe('Active Booking In Progress');
    expect(english(gateMessage({ kind: 'active-booking' })?.messageKey)).toBe(
      'You already have a booking in progress. Complete or check out of it before starting a new one.',
    );
    expect(english(gateMessage({ kind: 'pending-due' })?.titleKey)).toBe('Outstanding Charges');
    expect(english(gateMessage({ kind: 'pending-due' })?.messageKey)).toBe(
      'You have outstanding charges from a previous booking. Please clear them before booking again.',
    );
    expect(english(gateMessage({ kind: 'unverified' })?.titleKey)).toBe('Checking your account');
    expect(english(gateMessage({ kind: 'unverified' })?.messageKey)).toBe(
      'We could not check your bookings and charges just now. Please try again in a moment.',
    );
  });

  it('only the three station reasons are plain OK dialogs', () => {
    for (const kind of ['maintenance', 'inactive', 'closed'] as const) {
      expect(gateMessage({ kind })).toMatchObject({ action: null, actionLabelKey: null });
    }
  });

  it('offers the right extra button for the account reasons', () => {
    const booking = gateMessage({ kind: 'active-booking' });
    const charges = gateMessage({ kind: 'pending-due' });
    const retry = gateMessage({ kind: 'unverified' });
    expect(booking?.action).toBe('view-booking');
    expect(english(booking?.actionLabelKey)).toBe('View Booking');
    expect(charges?.action).toBe('view-charges');
    expect(english(charges?.actionLabelKey)).toBe('View Charges');
    expect(retry?.action).toBe('retry');
    expect(english(retry?.actionLabelKey)).toBe('Try again');
  });

  it('always gives a label when there is an action, and none when there is not', () => {
    for (const gate of gates) {
      const message = gateMessage(gate);
      expect(message?.action === null).toBe(message?.actionLabelKey === null);
    }
  });
});
