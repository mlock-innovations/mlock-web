import { describe, expect, it } from 'vitest';
import { eventDetail, eventPresentation } from '@/lib/bookings/timeline-events';
import type { BookingEvent } from '@/lib/bookings/types';

const event = (eventType: string, metadata: Record<string, unknown> | null): BookingEvent => ({
  id: 'e-1',
  eventType,
  fromStatus: null,
  toStatus: null,
  triggeredBy: 'system',
  metadata,
  createdAt: '2026-11-03T10:00:00.000Z',
});

describe('eventPresentation', () => {
  it.each([
    ['booking_confirmed', 'blue', 'check-circle'],
    ['booking_checked_in', 'green', 'log-in'],
    ['booking_checked_out', 'green', 'log-out'],
    ['booking_cancelled', 'red', 'x-circle'],
    ['booking_expired', 'amber', 'timer'],
    ['payment_succeeded', 'green', 'card'],
    ['payment_failed', 'red', 'card'],
    ['overtime_payment_succeeded', 'amber', 'clock'],
    ['door_opened', 'violet', 'lock-open'],
    ['door_closed', 'cyan', 'lock-closed'],
    ['locker_held', 'slate', 'lock-closed'],
  ])('%s: colour %s, icon %s, with its own words', (type, tone, icon) => {
    expect(eventPresentation(type)).toEqual({
      known: true,
      labelKey: `bookings.timeline.${type}.label`,
      descriptionKey: `bookings.timeline.${type}.description`,
      tone,
      icon,
    });
  });

  it('shows an event it has no words for by its own name, in plain grey, with no description', () => {
    expect(eventPresentation('locker_serviced_by_staff')).toEqual({
      known: false,
      rawLabel: 'locker serviced by staff',
      tone: 'slate',
      icon: 'dot',
    });
  });
});

describe('eventDetail', () => {
  it('gives nothing when there is no extra information', () => {
    expect(eventDetail(event('payment_succeeded', null))).toEqual([]);
    expect(eventDetail(event('payment_succeeded', {}))).toEqual([]);
    expect(eventDetail(event('door_opened', { amount_paise: 100 }))).toEqual([]);
  });

  it('gives the amount, the way of paying and the reference of a payment', () => {
    expect(
      eventDetail(event('payment_succeeded', { amount_paise: 6000, payment_method: 'wallet', razorpay_payment_id: 'pay_1' })),
    ).toEqual([
      { kind: 'amount', paise: 6000 },
      { kind: 'via', method: 'wallet' },
      { kind: 'reference', id: 'pay_1' },
    ]);
  });

  it('calls every way of paying other than the wallet a card payment', () => {
    expect(eventDetail(event('overtime_payment_succeeded', { payment_method: 'razorpay' }))).toEqual([{ kind: 'via', method: 'razorpay' }]);
    expect(eventDetail(event('payment_succeeded', { payment_method: 'upi' }))).toEqual([{ kind: 'via', method: 'razorpay' }]);
  });

  it('says how much was paid of the total when the wallet covered only part', () => {
    expect(eventDetail(event('payment_succeeded', { amount_paise: 6000, shortfall_paise: 2000 }))).toEqual([
      { kind: 'paid-of', paidPaise: 4000, totalPaise: 6000 },
    ]);
  });

  it('ignores a shortfall that is larger than the amount, instead of showing a negative payment', () => {
    expect(eventDetail(event('payment_succeeded', { amount_paise: 6000, shortfall_paise: 9000 }))).toEqual([{ kind: 'amount', paise: 6000 }]);
  });

  it.each([
    ['text', '6000'],
    ['a fraction', 59.5],
    ['negative', -5],
    ['zero', 0],
  ])('shows no amount when the amount is %s', (_name, value) => {
    expect(eventDetail(event('payment_succeeded', { amount_paise: value, payment_method: 'wallet' }))).toEqual([{ kind: 'via', method: 'wallet' }]);
  });

  it('shows no reference or way of paying that is empty or not text', () => {
    expect(eventDetail(event('payment_succeeded', { payment_method: '', razorpay_payment_id: 7 }))).toEqual([]);
  });

  it('gives the invoice of a confirmed booking', () => {
    expect(eventDetail(event('booking_confirmed', { invoice_number: 'MLK-1' }))).toEqual([{ kind: 'invoice', number: 'MLK-1' }]);
    expect(eventDetail(event('booking_confirmed', { invoice_number: '' }))).toEqual([]);
  });

  it('shows the written detail of a cancellation instead of its internal code', () => {
    expect(
      eventDetail(event('booking_cancelled', { reason: 'unpaid_booking_cancelled', detail: 'Payment not completed' })),
    ).toEqual([{ kind: 'reason', text: 'Payment not completed' }]);
    expect(eventDetail(event('booking_cancelled', { reason: 'payment_timeout', detail: 5 }))).toEqual([
      { kind: 'reason', text: 'payment timeout' },
    ]);
  });

  it('gives the reason of a cancellation in plain words', () => {
    expect(eventDetail(event('booking_cancelled', { reason: 'payment_timeout' }))).toEqual([{ kind: 'reason', text: 'payment timeout' }]);
    expect(eventDetail(event('booking_cancelled', { reason: 5 }))).toEqual([]);
  });
});

describe('eventDetail: cancel reason text is trimmed, as on the phone', () => {
  it('ignores a written detail that is only spaces and uses the reason code instead', () => {
    expect(eventDetail(event('booking_cancelled', { reason: 'payment_timeout', detail: '   ' }))).toEqual([
      { kind: 'reason', text: 'payment timeout' },
    ]);
  });

  it('trims the spaces around a written detail', () => {
    expect(eventDetail(event('booking_cancelled', { reason: 'x', detail: '  Payment not completed  ' }))).toEqual([
      { kind: 'reason', text: 'Payment not completed' },
    ]);
  });

  it('shows no reason line when the reason is only spaces', () => {
    expect(eventDetail(event('booking_cancelled', { reason: '   ' }))).toEqual([]);
  });

  it('trims the spaces around a reason code before turning underscores into spaces', () => {
    expect(eventDetail(event('booking_cancelled', { reason: '  payment_timeout ' }))).toEqual([
      { kind: 'reason', text: 'payment timeout' },
    ]);
  });
});
