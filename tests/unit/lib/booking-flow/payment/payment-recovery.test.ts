import { describe, expect, it } from 'vitest';
import { cancelFailureAction, classifyBookingStatus } from '@/lib/booking-flow/payment/payment-recovery';

describe('classifyBookingStatus', () => {
  it.each(['confirmed', 'active', 'completed'])('%s means the booking is paid', (status) => {
    expect(classifyBookingStatus(status)).toBe('paid');
  });

  it('pending means the booking is still waiting for payment', () => {
    expect(classifyBookingStatus('pending')).toBe('waiting');
  });

  it.each(['cancelled', 'expired'])('%s means the booking has ended', (status) => {
    expect(classifyBookingStatus(status)).toBe('ended');
  });

  it.each([null, undefined, '', 'something_new', 42])('%s is unknown, never guessed', (status) => {
    expect(classifyBookingStatus(status)).toBe('unknown');
  });
});

describe('cancelFailureAction', () => {
  it('a 409 means the booking changed on the server, so check it again', () => {
    expect(cancelFailureAction(409)).toBe('recheck');
  });

  it.each([0, 400, 401, 404, 500, 503, null])('status %s is shown to the customer as a failure', (status) => {
    expect(cancelFailureAction(status)).toBe('tell_user');
  });
});
