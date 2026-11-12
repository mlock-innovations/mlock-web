import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { actualDurationMinutes, dimensionsText, durationParts, lockerPosition, shortBookingId, showsPhoneStored, statusLook, wasPaid } from '@/lib/bookings/detail-facts';
import type { BookingEvent } from '@/lib/bookings/types';

const event = (eventType: string): BookingEvent => ({ id: eventType, eventType, fromStatus: null, toStatus: null, triggeredBy: 'system', metadata: null, createdAt: '2026-11-03T09:55:00.000Z' });

function lookup(tree: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), tree);
}

describe('wasPaid', () => {
  it('is true only when a payment really succeeded, because the status alone does not say money moved', () => {
    expect(wasPaid([event('booking_confirmed'), event('payment_succeeded')])).toBe(true);
    expect(wasPaid([event('booking_confirmed'), event('payment_failed')])).toBe(false);
    expect(wasPaid([event('overtime_payment_succeeded')])).toBe(false);
    expect(wasPaid([])).toBe(false);
  });
});

describe('actualDurationMinutes', () => {
  it('is the time between the real start and the real end, rounded to whole minutes', () => {
    expect(actualDurationMinutes({ actualStart: '2026-11-03T09:56:00.000Z', actualEnd: '2026-11-03T10:50:00.000Z' })).toBe(54);
    expect(actualDurationMinutes({ actualStart: '2026-11-03T09:56:00.000Z', actualEnd: '2026-11-03T09:56:40.000Z' })).toBe(1);
  });

  it('is unknown when either time is missing, unreadable, or the end is before the start', () => {
    expect(actualDurationMinutes({ actualStart: null, actualEnd: '2026-11-03T10:50:00.000Z' })).toBeNull();
    expect(actualDurationMinutes({ actualStart: '2026-11-03T09:56:00.000Z', actualEnd: null })).toBeNull();
    expect(actualDurationMinutes({ actualStart: 'x', actualEnd: '2026-11-03T10:50:00.000Z' })).toBeNull();
    expect(actualDurationMinutes({ actualStart: '2026-11-03T10:50:00.000Z', actualEnd: '2026-11-03T09:56:00.000Z' })).toBeNull();
  });
});

describe('durationParts', () => {
  it.each([
    [0, { hours: 0, minutes: 0 }],
    [45, { hours: 0, minutes: 45 }],
    [120, { hours: 2, minutes: 0 }],
    [135, { hours: 2, minutes: 15 }],
  ])('splits %i minutes into hours and minutes', (total, parts) => {
    expect(durationParts(total)).toEqual(parts);
  });
});

describe('shortBookingId', () => {
  it('is the first eight characters in capitals, as on the phone', () => {
    expect(shortBookingId('3f2a9c10-77aa-4b11-9d00-aabbccddeeff')).toBe('3F2A9C10');
    expect(shortBookingId('ab')).toBe('AB');
  });
});

describe('showsPhoneStored', () => {
  it('shows it for a stored phone, except on a booking that never went ahead', () => {
    expect(showsPhoneStored({ phoneStored: true, status: 'completed' })).toBe(true);
    expect(showsPhoneStored({ phoneStored: true, status: 'active' })).toBe(true);
    for (const status of ['cancelled', 'expired', 'pending']) expect(showsPhoneStored({ phoneStored: true, status })).toBe(false);
    expect(showsPhoneStored({ phoneStored: false, status: 'completed' })).toBe(false);
  });
});

describe('statusLook', () => {
  it.each([
    ['completed', 'bookings.status.completed', '#16a34a', '#f0fdf4', 'check-circle'],
    ['cancelled', 'bookings.status.cancelled', '#dc2626', '#fef2f2', 'x-circle'],
    ['confirmed', 'bookings.status.confirmed', '#2563eb', '#eff6ff', 'clock'],
    ['active', 'bookings.status.active', '#16a34a', '#f0fdf4', 'radio'],
    ['expired', 'bookings.status.expired', '#d97706', '#fffbeb', 'warning'],
  ])('looks right for %s', (status, labelKey, color, bg, icon) => {
    expect(statusLook(status)).toEqual({ labelKey, color, bg, icon });
  });

  it('shows a status it does not know in its own words, in grey', () => {
    expect(statusLook('weird')).toEqual({ labelKey: null, color: '#64748b', bg: '#f8fafc', icon: 'dot' });
  });

  it('only uses words that exist in English and Hindi', () => {
    for (const status of ['completed', 'cancelled', 'confirmed', 'active', 'expired']) {
      const key = statusLook(status).labelKey ?? '';
      expect(typeof lookup(en, key)).toBe('string');
      expect(typeof lookup(hi, key)).toBe('string');
    }
  });
});

describe('lockerPosition and dimensionsText', () => {
  it('gives the row and column only when both are known', () => {
    expect(lockerPosition({ rowPosition: 2, columnPosition: 3 })).toEqual({ row: 2, column: 3 });
    expect(lockerPosition({ rowPosition: 0, columnPosition: 0 })).toEqual({ row: 0, column: 0 });
    expect(lockerPosition({ rowPosition: 2, columnPosition: null })).toBeNull();
    expect(lockerPosition({ rowPosition: null, columnPosition: null })).toBeNull();
  });

  it('writes the size only when all three sides are known', () => {
    expect(dimensionsText({ heightCm: 30, widthCm: 40, depthCm: 50 })).toBe('30×40×50 cm');
    expect(dimensionsText({ heightCm: 30, widthCm: null, depthCm: 50 })).toBeNull();
  });
});
