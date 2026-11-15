import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import * as payModule from '@/lib/booking-flow/payment/pay-for-booking';
import { payForBooking } from '@/lib/booking-flow/payment/pay-for-booking';
import type { PayInput } from '@/lib/booking-flow/payment/pay-for-booking';
import type { CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { fakeApi } from '../../money-flow/test-helpers';

const created = () => ({
  success: true,
  data: {
    booking: { id: 'b-1', invoice_number: 'INV-1', status: 'pending' },
    razorpayOrderId: 'order_1',
    priceBreakdown: { total_paise: 8000 },
  },
});
const bookingIs = (status: string) => ({ success: true, data: { booking: { status } } });

const input: PayInput = {
  request: { lockerId: 'l-1', stationId: 's-1', durationMinutes: 90, useWallet: false, couponCode: null, phoneStored: false },
  method: 'razorpay',
  shownAmountPaise: 8000,
  lockerName: 'Medium',
  idempotencyKey: 'key-1',
  prefill: { email: 'a@b.c' },
};

const CANCEL_PATH = '/api/v1/bookings/b-1/cancel';

function setup(cancel: () => Promise<unknown> = async () => ({ success: true })) {
  const { api, post, get } = fakeApi();
  post.mockImplementation(async (path) => (path === '/api/v1/bookings' ? created() : cancel()));
  const checkout = vi.fn<(request: CheckoutRequest) => Promise<CheckoutResult>>();
  const sleep = vi.fn<(ms: number) => Promise<void>>(async () => undefined);
  const cancels = () => post.mock.calls.filter(([path]) => path === CANCEL_PATH);
  return { context: { api, token: 'tok', checkout, sleep, now: () => new Date('2026-11-05T10:00:00.000Z') }, get, checkout, cancels };
}

describe('payForBooking: a payment that does not complete is cancelled, never held', () => {
  it('cancels the booking and frees the locker when the person closes the window', async () => {
    const { context, get, checkout, cancels } = setup();
    checkout.mockResolvedValue({ status: 'cancelled' });
    await expect(payForBooking(context, input)).resolves.toEqual({ kind: 'not-paid', bookingId: 'b-1', dismissed: true, description: null });
    expect(cancels()).toEqual([[CANCEL_PATH, { reason: 'Payment not completed', paymentAbandoned: true }, 'tok']]);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("cancels the booking, and keeps the bank's reason, when the payment fails", async () => {
    const { context, checkout, cancels } = setup();
    checkout.mockResolvedValue({ status: 'failed', description: 'Card declined' });
    await expect(payForBooking(context, input)).resolves.toEqual({ kind: 'not-paid', bookingId: 'b-1', dismissed: false, description: 'Card declined' });
    expect(cancels()).toHaveLength(1);
  });

  it('cancels the booking when the payment window itself blew up', async () => {
    const { context, checkout, cancels } = setup();
    checkout.mockRejectedValue(new Error('script'));
    await expect(payForBooking(context, input)).resolves.toEqual({ kind: 'not-paid', bookingId: 'b-1', dismissed: false, description: null });
    expect(cancels()).toHaveLength(1);
  });

  it('confirms, and does not cancel, when the money was taken', async () => {
    const { context, checkout, cancels } = setup();
    checkout.mockResolvedValue({ status: 'paid' } as CheckoutResult);
    await expect(payForBooking(context, input)).resolves.toEqual({ kind: 'confirmed', bookingId: 'b-1' });
    expect(cancels()).toEqual([]);
  });

  it('confirms when the server refuses the cancel because the booking was paid at the last moment', async () => {
    const { context, get, checkout } = setup(async () => {
      throw new ApiError(409, 'Cannot cancel', undefined, { code: 'CONFLICT' });
    });
    get.mockResolvedValueOnce(bookingIs('pending')).mockResolvedValueOnce(bookingIs('active'));
    checkout.mockResolvedValue({ status: 'cancelled' });
    await expect(payForBooking(context, input)).resolves.toEqual({ kind: 'confirmed', bookingId: 'b-1' });
  });

  it('treats a booking that had already ended as not paid, with the locker free', async () => {
    const { context, get, checkout } = setup(async () => {
      throw new ApiError(409, 'Cannot cancel', undefined, { code: 'CONFLICT' });
    });
    get.mockResolvedValueOnce(bookingIs('pending')).mockResolvedValueOnce(bookingIs('expired'));
    checkout.mockResolvedValue({ status: 'cancelled' });
    await expect(payForBooking(context, input)).resolves.toMatchObject({ kind: 'not-paid', bookingId: 'b-1' });
  });

  it('says the release is unconfirmed, and never claims it was released, when the connection is down', async () => {
    const { context, checkout, cancels } = setup(async () => {
      throw new ApiError(0, 'offline', undefined, { code: 'NETWORK_UNAVAILABLE', isNetwork: true });
    });
    checkout.mockResolvedValue({ status: 'cancelled' });
    await expect(payForBooking(context, input)).resolves.toEqual({ kind: 'release-unconfirmed', bookingId: 'b-1', dismissed: true, description: null });
    expect(cancels()).toHaveLength(1);
  });

  it('says the release is unconfirmed on a server error', async () => {
    const { context, checkout } = setup(async () => {
      throw new ApiError(500, 'Server error', undefined, { code: 'INTERNAL' });
    });
    checkout.mockResolvedValue({ status: 'failed', description: 'Card declined' });
    await expect(payForBooking(context, input)).resolves.toEqual({ kind: 'release-unconfirmed', bookingId: 'b-1', dismissed: false, description: 'Card declined' });
  });

  it('never sends a cancel for a booking that is already paid', async () => {
    const { context, get, checkout, cancels } = setup();
    get.mockResolvedValue(bookingIs('active'));
    checkout.mockResolvedValue({ status: 'cancelled' });
    await expect(payForBooking(context, input)).resolves.toEqual({ kind: 'confirmed', bookingId: 'b-1' });
    expect(cancels()).toEqual([]);
  });

  it('sends no cancel for a booking that already ended, and reports it as not paid', async () => {
    const { context, get, checkout, cancels } = setup();
    get.mockResolvedValue(bookingIs('expired'));
    checkout.mockResolvedValue({ status: 'failed', description: 'Card declined' });
    await expect(payForBooking(context, input)).resolves.toEqual({ kind: 'not-paid', bookingId: 'b-1', dismissed: false, description: 'Card declined' });
    expect(cancels()).toEqual([]);
  });

  it('no longer offers a retry on the same order: every Pay press starts a fresh booking', () => {
    expect(payModule).not.toHaveProperty('retryHeldPayment');
  });
});
