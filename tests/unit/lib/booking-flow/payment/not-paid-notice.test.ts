import { describe, expect, it } from 'vitest';
import { notPaidNotice } from '@/lib/booking-flow/payment/not-paid-notice';

describe('notPaidNotice: what the customer is told when a payment did not complete', () => {
  it('says the window was closed and the locker released, when the person dismissed it', () => {
    expect(notPaidNotice({ kind: 'not-paid', bookingId: 'b-1', dismissed: true, description: null })).toEqual({
      messageKey: 'payment.notPaidDismissedMsg',
      reason: null,
    });
  });

  it("says the payment did not go through, and passes on the bank's reason", () => {
    expect(notPaidNotice({ kind: 'not-paid', bookingId: 'b-1', dismissed: false, description: 'Card declined' })).toEqual({
      messageKey: 'payment.notPaidFailedMsg',
      reason: 'Card declined',
    });
  });

  it('says the payment did not go through, with no reason when the bank gave none', () => {
    expect(notPaidNotice({ kind: 'not-paid', bookingId: 'b-1', dismissed: false, description: null })).toEqual({
      messageKey: 'payment.notPaidFailedMsg',
      reason: null,
    });
  });

  it.each([
    [true, null],
    [false, 'Card declined'],
  ])('never claims the locker was released when the cancel could not be confirmed (dismissed: %s)', (dismissed, description) => {
    expect(notPaidNotice({ kind: 'release-unconfirmed', bookingId: 'b-1', dismissed, description })).toEqual({
      messageKey: 'payment.releaseUnconfirmedMsg',
      reason: null,
    });
  });
});
