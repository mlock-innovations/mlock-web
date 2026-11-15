import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { cancelHeldBooking, checkHeldBooking } from '@/lib/booking-flow/payment/pay-for-booking';
import { fakeApi } from '../../money-flow/test-helpers';

const bookingIs = (status: string) => ({ success: true, data: { booking: { status } } });

function setup() {
  const { api, post, get } = fakeApi();
  const cancels = () => post.mock.calls.filter(([path]) => path === '/api/v1/bookings/b-1/cancel');
  return { context: { api }, post, get, cancels };
}

describe('cancelHeldBooking: cancels an unpaid booking and never claims more than it knows', () => {
  it('cancels the booking and says so', async () => {
    const { context, post, cancels } = setup();
    post.mockResolvedValue({ success: true });
    await expect(cancelHeldBooking(context.api, 'tok', 'b-1')).resolves.toBe('cancelled');
    expect(cancels()).toEqual([['/api/v1/bookings/b-1/cancel', { reason: 'Cancelled by customer' }, 'tok']]);
  });

  it('reports paid when a refused cancel (409) finds the booking was paid at the last moment', async () => {
    const { context, post, get } = setup();
    post.mockRejectedValue(new ApiError(409, 'Cannot cancel', undefined, { code: 'CONFLICT' }));
    get.mockResolvedValue(bookingIs('active'));
    await expect(cancelHeldBooking(context.api, 'tok', 'b-1')).resolves.toBe('paid');
  });

  it('reports cancelled when a refused cancel (409) finds the booking had already ended', async () => {
    const { context, post, get } = setup();
    post.mockRejectedValue(new ApiError(409, 'Cannot cancel', undefined, { code: 'CONFLICT' }));
    get.mockResolvedValue(bookingIs('expired'));
    await expect(cancelHeldBooking(context.api, 'tok', 'b-1')).resolves.toBe('cancelled');
  });

  it('reports failed when a refused cancel (409) still leaves the booking waiting', async () => {
    const { context, post, get } = setup();
    post.mockRejectedValue(new ApiError(409, 'Cannot cancel', undefined, { code: 'CONFLICT' }));
    get.mockResolvedValue(bookingIs('pending'));
    await expect(cancelHeldBooking(context.api, 'tok', 'b-1')).resolves.toBe('failed');
  });

  it('reports failed, and never claims the booking was released, when the connection is down', async () => {
    const { context, post } = setup();
    post.mockRejectedValue(new ApiError(0, 'offline', undefined, { code: 'NETWORK_UNAVAILABLE', isNetwork: true }));
    await expect(cancelHeldBooking(context.api, 'tok', 'b-1')).resolves.toBe('failed');
  });

  it('reports failed on a server error', async () => {
    const { context, post } = setup();
    post.mockRejectedValue(new ApiError(500, 'Server error', undefined, { code: 'INTERNAL' }));
    await expect(cancelHeldBooking(context.api, 'tok', 'b-1')).resolves.toBe('failed');
  });
});

describe('checkHeldBooking', () => {
  it.each([
    ['confirmed', 'paid'],
    ['pending', 'waiting'],
    ['cancelled', 'ended'],
  ])('reads %s as %s', async (status, expected) => {
    const { context, get } = setup();
    get.mockResolvedValue(bookingIs(status));
    await expect(checkHeldBooking(context.api, 'tok', 'b-1')).resolves.toBe(expected);
  });

  it('says unknown, never a guess, when the status cannot be read', async () => {
    const { context, get } = setup();
    get.mockRejectedValue(new Error('offline'));
    await expect(checkHeldBooking(context.api, 'tok', 'b-1')).resolves.toBe('unknown');
  });
});
