import { describe, expect, it } from 'vitest';
import { cancelHeldBooking } from '@/lib/booking-flow/payment/pay-for-booking';
import { leaveDestination } from '@/lib/booking-flow/payment/payment-recovery';
import { fakeApi } from '../../money-flow/test-helpers';

describe('leaveDestination: where the customer goes after pressing back on a held payment', () => {
  it('goes to the confirmed page when the booking turned out to be paid', () => {
    expect(leaveDestination('paid')).toBe('confirmed');
  });

  it('goes Home once the booking is cancelled', () => {
    expect(leaveDestination('cancelled')).toBe('home');
  });

  it('still goes Home when the cancel could not be confirmed, because the server frees an abandoned booking itself', () => {
    expect(leaveDestination('failed')).toBe('home');
  });
});

describe('cancelHeldBooking: the reason recorded', () => {
  it('records the reason it is given, so support can tell leaving the page from a deliberate cancel', async () => {
    const { api, post } = fakeApi();
    post.mockResolvedValue({ success: true });
    await expect(cancelHeldBooking(api, 'tok', 'b-1', 'Left the payment page')).resolves.toBe('cancelled');
    expect(post.mock.calls).toEqual([['/api/v1/bookings/b-1/cancel', { reason: 'Left the payment page' }, 'tok']]);
  });
});
