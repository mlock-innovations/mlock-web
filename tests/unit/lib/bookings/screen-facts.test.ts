import { describe, expect, it } from 'vitest';
import { lockerSizeLabel, paymentMethodOf, receiptTotals, stationAddress } from '@/lib/bookings/screen-facts';
import type { BookingEvent } from '@/lib/bookings/types';

const event = (eventType: string, metadata: Record<string, unknown> | null): BookingEvent => ({
  id: `e-${eventType}`,
  eventType,
  fromStatus: null,
  toStatus: null,
  triggeredBy: 'system',
  metadata,
  createdAt: '2026-11-03T10:00:00.000Z',
});

describe('receiptTotals', () => {
  it('is just the locker charge when no overtime was paid', () => {
    expect(receiptTotals(5000, [event('door_opened', null)])).toEqual({ overtimePaise: 0, totalPaise: 5000 });
  });

  it('adds the overtime that was actually paid, read from the overtime payment event', () => {
    const events = [event('payment_succeeded', { amount_paise: 5000 }), event('overtime_payment_succeeded', { amount_paise: 1250 })];
    expect(receiptTotals(5000, events)).toEqual({ overtimePaise: 1250, totalPaise: 6250 });
  });

  it('ignores an overtime event whose amount is missing, text, negative or a fraction, rather than guess', () => {
    for (const amount of [undefined, '1250', -5, 12.5, null, Number.NaN]) {
      expect(receiptTotals(5000, [event('overtime_payment_succeeded', { amount_paise: amount })])).toEqual({
        overtimePaise: 0,
        totalPaise: 5000,
      });
    }
    expect(receiptTotals(5000, [event('overtime_payment_succeeded', null)]).totalPaise).toBe(5000);
  });

  it('uses the first overtime payment event, as the phone app does', () => {
    const events = [event('overtime_payment_succeeded', { amount_paise: 100 }), event('overtime_payment_succeeded', { amount_paise: 900 })];
    expect(receiptTotals(5000, events).overtimePaise).toBe(100);
  });
});

describe('lockerSizeLabel', () => {
  it('capitalises the first letter', () => {
    expect(lockerSizeLabel('medium')).toBe('Medium');
  });
  it('gives null for an empty size so the screen shows a dash', () => {
    expect(lockerSizeLabel('')).toBeNull();
  });
});

describe('stationAddress', () => {
  it('joins street, area and city with commas', () => {
    expect(stationAddress({ addressLine1: '12 MG Road', area: 'Vijay Nagar', city: 'Indore' })).toBe('12 MG Road, Vijay Nagar, Indore');
  });
  it('leaves out empty parts instead of leaving stray commas', () => {
    expect(stationAddress({ addressLine1: '12 MG Road', area: '', city: 'Indore' })).toBe('12 MG Road, Indore');
  });
});

describe('paymentMethodOf', () => {
  it('is wallet only for the wallet gateway; anything else is shown as Razorpay, as the phone app does', () => {
    expect(paymentMethodOf('wallet')).toBe('wallet');
    expect(paymentMethodOf('razorpay')).toBe('razorpay');
    expect(paymentMethodOf('')).toBe('razorpay');
  });
});
