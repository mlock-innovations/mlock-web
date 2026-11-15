import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { createBooking, isRetryableBookingFailure } from '@/lib/booking-flow/payment/create-booking';
import { fakeApi } from '../../money-flow/test-helpers';

const request = { lockerId: 'l-1', stationId: 's-1', durationMinutes: 90, useWallet: true, couponCode: null, phoneStored: false };
const answer = { success: true, data: { booking: { id: 'b-1', invoice_number: 'INV-1', status: 'active' }, razorpayOrderId: null, priceBreakdown: { total_paise: 8000 } } };
const dropped = () => new ApiError(0, 'offline', undefined, { code: 'NETWORK_UNAVAILABLE', isNetwork: true });
const busy = () => new ApiError(409, 'Still working', undefined, { code: 'REQUEST_IN_PROGRESS' });
const now = () => new Date('2026-11-03T10:00:00.000Z');

function setup() {
  const { api, post } = fakeApi();
  const sleep = vi.fn<(ms: number) => Promise<void>>(async () => undefined);
  return { api, post, sleep };
}

describe('createBooking', () => {
  it('sends exactly the fields the server expects, with the key as a header', async () => {
    const { api, post, sleep } = setup();
    post.mockResolvedValue(answer);
    await createBooking(api, 'tok', request, 'key-1', { sleep, now });
    expect(post).toHaveBeenCalledWith(
      '/api/v1/bookings',
      {
        lockerId: 'l-1',
        stationId: 's-1',
        scheduledStart: '2026-11-03T10:00:00.000Z',
        durationMinutes: 90,
        useWallet: true,
        couponCode: null,
        phoneStored: false,
      },
      'tok',
      { headers: { 'Idempotency-Key': 'key-1' } },
    );
  });

  it('returns the booking the server made, read field by field', async () => {
    const { api, post, sleep } = setup();
    post.mockResolvedValue(answer);
    await expect(createBooking(api, 'tok', request, 'key-1', { sleep, now })).resolves.toEqual({
      booking: { id: 'b-1', invoice_number: 'INV-1', status: 'active' },
      razorpayOrderId: null,
      totalPaise: 8000,
    });
  });

  it('refuses an answer it cannot read, and does not repeat the request', async () => {
    const { api, post, sleep } = setup();
    post.mockResolvedValue({ success: true, data: { booking: {} } });
    await expect(createBooking(api, 'tok', request, 'key-1', { sleep, now })).rejects.toBeInstanceOf(ApiError);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('repeats the same request with the same key and time when the connection dropped, then succeeds', async () => {
    const { api, post, sleep } = setup();
    post.mockRejectedValueOnce(dropped()).mockRejectedValueOnce(busy()).mockResolvedValue(answer);
    await createBooking(api, 'tok', request, 'key-1', { sleep, now });
    expect(post).toHaveBeenCalledTimes(3);
    expect(post.mock.calls[1]).toEqual(post.mock.calls[0]);
    expect(post.mock.calls[2]).toEqual(post.mock.calls[0]);
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([1500, 1500]);
  });

  it('gives up after the last wait and reports the last failure', async () => {
    const { api, post, sleep } = setup();
    const failure = dropped();
    post.mockRejectedValue(failure);
    await expect(createBooking(api, 'tok', request, 'key-1', { sleep, now })).rejects.toBe(failure);
    expect(post).toHaveBeenCalledTimes(5);
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([1500, 1500, 2000, 2500]);
  });

  it.each([
    new ApiError(400, 'Bad', undefined, { code: 'VALIDATION_ERROR' }),
    new ApiError(402, 'Low balance', undefined, { code: 'INSUFFICIENT_BALANCE' }),
    new ApiError(500, 'Boom', undefined, { code: 'INTERNAL_ERROR' }),
    new Error('plain'),
  ])('does not repeat a request that failed with %s', async (failure) => {
    const { api, post, sleep } = setup();
    post.mockRejectedValue(failure);
    await expect(createBooking(api, 'tok', request, 'key-1', { sleep, now })).rejects.toBe(failure);
    expect(post).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });
});

describe('isRetryableBookingFailure', () => {
  it('is true only for no answer at all, or the server still working on the same key', () => {
    expect(isRetryableBookingFailure(dropped())).toBe(true);
    expect(isRetryableBookingFailure(busy())).toBe(true);
    expect(isRetryableBookingFailure(new ApiError(503, 'x', undefined, { code: 'UNAVAILABLE' }))).toBe(false);
    expect(isRetryableBookingFailure(new Error('x'))).toBe(false);
  });
});
