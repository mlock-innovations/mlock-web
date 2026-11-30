import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { payForBooking } from '@/lib/booking-flow/payment/pay-for-booking';
import type { PayInput } from '@/lib/booking-flow/payment/pay-for-booking';
import type { CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { fakeApi } from '../../money-flow/test-helpers';

const created = (overrides: { status?: string; order?: string | null; total?: number } = {}) => ({
  success: true,
  data: {
    booking: { id: 'b-1', invoice_number: 'INV-1', status: overrides.status ?? 'pending' },
    razorpayOrderId: overrides.order === undefined ? 'order_1' : overrides.order,
    priceBreakdown: { total_paise: overrides.total ?? 8000 },
  },
});
const bookingIs = (status: string) => ({ success: true, data: { booking: { status } } });

const baseInput: PayInput = {
  request: { lockerId: 'l-1', stationId: 's-1', durationMinutes: 90, useWallet: false, couponCode: null, phoneStored: false },
  method: 'razorpay',
  shownAmountPaise: 8000,
  lockerName: 'Medium',
  idempotencyKey: 'key-1',
  prefill: { email: 'a@b.c' },
};

function setup() {
  const { api, post, get } = fakeApi();
  const checkout = vi.fn<(request: CheckoutRequest) => Promise<CheckoutResult>>();
  const sleep = vi.fn<(ms: number) => Promise<void>>(async () => undefined);
  const cancels = () => post.mock.calls.filter(([path]) => path === '/api/v1/bookings/b-1/cancel');
  return { context: { api, token: 'tok', checkout, sleep, now: () => new Date('2026-11-03T10:00:00.000Z') }, post, get, checkout, cancels };
}

/** First call creates the booking; later calls (the cancel) get `cancel`. */
function answerPosts(post: ReturnType<typeof setup>['post'], first: unknown, cancel: () => Promise<unknown> = async () => ({ success: true })) {
  post.mockImplementation(async (path) => (path === '/api/v1/bookings' ? first : cancel()));
}

describe('payForBooking: wallet', () => {
  it('is confirmed as soon as the booking is made, and never opens the payment window', async () => {
    const { context, post, checkout } = setup();
    answerPosts(post, created({ status: 'active', order: null }));
    await expect(payForBooking(context, { ...baseInput, method: 'wallet', request: { ...baseInput.request, useWallet: true } })).resolves.toEqual({
      kind: 'confirmed',
      bookingId: 'b-1',
    });
    expect(checkout).not.toHaveBeenCalled();
  });
});

describe('payForBooking: card or UPI', () => {
  it('opens the payment window for the server\'s order, the server\'s amount and the locker name', async () => {
    const { context, post, checkout } = setup();
    answerPosts(post, created());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    await expect(payForBooking(context, baseInput)).resolves.toEqual({ kind: 'confirmed', bookingId: 'b-1' });
    expect(checkout).toHaveBeenCalledWith({
      orderId: 'order_1',
      amountPaise: 8000,
      description: 'MLock Locker Booking — Medium',
      prefill: { email: 'a@b.c' },
    });
  });

  it('goes straight to confirmed when a repeated request finds the booking already paid', async () => {
    const { context, post, checkout } = setup();
    answerPosts(post, created({ status: 'active' }));
    await expect(payForBooking(context, baseInput)).resolves.toEqual({ kind: 'confirmed', bookingId: 'b-1' });
    expect(checkout).not.toHaveBeenCalled();
  });

  it.each(['active', 'completed'])('does not release a booking that turns out to be %s: it was paid', async (status) => {
    const { context, post, get, checkout, cancels } = setup();
    answerPosts(post, created());
    get.mockResolvedValue(bookingIs(status));
    checkout.mockResolvedValue({ status: 'failed', description: null });
    await expect(payForBooking(context, baseInput)).resolves.toEqual({ kind: 'confirmed', bookingId: 'b-1' });
    expect(cancels()).toEqual([]);
  });

  it('releases the booking, without opening the window, when the server sent no order', async () => {
    const { context, post, checkout, cancels } = setup();
    answerPosts(post, created({ order: null }));
    await expect(payForBooking(context, baseInput)).resolves.toEqual({ kind: 'no-order', released: true });
    expect(checkout).not.toHaveBeenCalled();
    expect(cancels()[0]?.[1]).toEqual({ reason: 'Payment could not be started' });
  });

  it('never charges an amount the person did not see: a different price releases the booking and opens nothing', async () => {
    const { context, post, checkout, cancels } = setup();
    answerPosts(post, created({ total: 9000 }));
    await expect(payForBooking(context, baseInput)).resolves.toEqual({ kind: 'price-changed', newAmountPaise: 9000, released: true });
    expect(checkout).not.toHaveBeenCalled();
    expect(cancels()[0]?.[1]).toEqual({ reason: 'Price changed before payment' });
  });
});

describe('payForBooking: the booking could not be made', () => {
  it('reports a dropped connection as an unknown outcome, and does not touch any booking', async () => {
    const { context, post, checkout, cancels } = setup();
    post.mockRejectedValue(new ApiError(0, 'offline', undefined, { code: 'NETWORK_UNAVAILABLE', isNetwork: true }));
    const outcome = await payForBooking(context, baseInput);
    expect(outcome).toMatchObject({ kind: 'booking-failed', failure: { kind: 'connection-dropped', outcomeUnknown: true } });
    expect(checkout).not.toHaveBeenCalled();
    expect(cancels()).toEqual([]);
  });

  it('reports the server\'s own words for a refusal', async () => {
    const { context, post } = setup();
    post.mockRejectedValue(new ApiError(400, 'Locker is no longer available', undefined, { code: 'LOCKER_UNAVAILABLE' }));
    await expect(payForBooking(context, baseInput)).resolves.toMatchObject({
      kind: 'booking-failed',
      failure: { kind: 'server', message: 'Locker is no longer available', code: 'LOCKER_UNAVAILABLE', outcomeUnknown: false },
    });
  });
});
