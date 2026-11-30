import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import type { CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { payOvertimeWithRazorpay } from '@/lib/money-flow/overtime/pay-overtime-razorpay';
import { fakeApi } from '../test-helpers';

const order = (overrides: Record<string, unknown> = {}) => ({
  success: true,
  data: { booking_id: 'b-1', overtime_amount_paise: 2500, razorpay_order_id: 'order_9', ...overrides },
});
const started = { success: true, data: { booking: { status: 'active', checkout_requested_at: '2026-11-02T10:00:00Z' } } };
const waiting = { success: true, data: { booking: { status: 'active', checkout_requested_at: null } } };
const input = { bookingId: 'b-1', shownAmountPaise: 2500 };

function setup() {
  const { api, post, get } = fakeApi();
  const checkout = vi.fn<(request: CheckoutRequest) => Promise<CheckoutResult>>();
  const onConfirming = vi.fn<() => void>();
  const sleep = vi.fn<(ms: number) => Promise<void>>(async () => undefined);
  return { context: { api, token: 'tok', checkout, onConfirming, sleep }, post, get, checkout, onConfirming };
}

describe('payOvertimeWithRazorpay', () => {
  it('asks the server for a card order for this booking, naming the amount that was shown', async () => {
    const { context, post, checkout, get } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    get.mockResolvedValue(started);
    await payOvertimeWithRazorpay(context, input);
    expect(post).toHaveBeenCalledWith('/api/v1/bookings/b-1/overtime-payment', { paymentMethod: 'razorpay', expectedAmountPaise: 2500 }, 'tok');
  });

  it('opens the payment window for the order and the amount that was shown', async () => {
    const { context, post, checkout, get } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    get.mockResolvedValue(started);
    await payOvertimeWithRazorpay(context, { ...input, prefill: { contact: '+911234567890' } });
    expect(checkout).toHaveBeenCalledWith({
      orderId: 'order_9',
      amountPaise: 2500,
      description: 'MLock Overtime Payment',
      prefill: { contact: '+911234567890' },
    });
  });

  it('does not open the payment window when the order is for a different amount', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order({ overtime_amount_paise: 3000 }));
    await expect(payOvertimeWithRazorpay(context, input)).resolves.toEqual({ kind: 'amount-changed', newAmountPaise: 3000 });
    expect(checkout).not.toHaveBeenCalled();
  });

  it('after a payment, tells the screen it is confirming, then says checkout started', async () => {
    const { context, post, checkout, get, onConfirming } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    get.mockResolvedValueOnce(waiting).mockResolvedValueOnce(started);
    await expect(payOvertimeWithRazorpay(context, input)).resolves.toEqual({ kind: 'checkout-started' });
    expect(onConfirming).toHaveBeenCalledTimes(1);
  });

  it('says the payment was received when the server has not started checkout in time', async () => {
    const { context, post, checkout, get } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    get.mockResolvedValue(waiting);
    await expect(payOvertimeWithRazorpay(context, input)).resolves.toEqual({ kind: 'received-pending' });
  });

  it('says cancelled, and never looks at the booking, when the person closes the window', async () => {
    const { context, post, checkout, get, onConfirming } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'cancelled' });
    await expect(payOvertimeWithRazorpay(context, input)).resolves.toEqual({ kind: 'cancelled' });
    expect(get).not.toHaveBeenCalled();
    expect(onConfirming).not.toHaveBeenCalled();
  });

  it('reports a failed payment with its description', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'failed', description: 'Card declined' });
    await expect(payOvertimeWithRazorpay(context, input)).resolves.toEqual({ kind: 'payment-failed', description: 'Card declined' });
  });

  it('treats a payment window that crashes as a failed payment', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockRejectedValue(new Error('script blocked'));
    await expect(payOvertimeWithRazorpay(context, input)).resolves.toEqual({ kind: 'payment-failed', description: null });
  });

  it('does not open the window for an order it cannot read', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order({ razorpay_order_id: '' }));
    const outcome = await payOvertimeWithRazorpay(context, input);
    expect(outcome.kind).toBe('order-failed');
    expect(checkout).not.toHaveBeenCalled();
  });

  it('reports the server refusing to make an order', async () => {
    const { context, post, checkout } = setup();
    post.mockRejectedValue(new ApiError(409, 'Already paid', null, { code: 'CONFLICT' }));
    await expect(payOvertimeWithRazorpay(context, input)).resolves.toEqual({
      kind: 'order-failed',
      failure: { kind: 'server', message: 'Already paid', code: 'CONFLICT', outcomeUnknown: false },
    });
    expect(checkout).not.toHaveBeenCalled();
  });

  it('says the amount changed, and never opens the window, when the server refuses because the amount is no longer the one shown', async () => {
    const { context, post, checkout } = setup();
    const body = { success: false, error: { code: 'OVERTIME_AMOUNT_CHANGED', message: 'changed', details: { overtime_amount_paise: 3000 } } };
    post.mockRejectedValue(new ApiError(409, 'changed', body, { code: 'OVERTIME_AMOUNT_CHANGED' }));
    await expect(payOvertimeWithRazorpay(context, input)).resolves.toEqual({ kind: 'amount-changed', newAmountPaise: 3000 });
    expect(checkout).not.toHaveBeenCalled();
  });

  it('treats an amount-changed refusal with no readable amount as an ordinary order failure', async () => {
    const { context, post, checkout } = setup();
    post.mockRejectedValue(new ApiError(409, 'changed', null, { code: 'OVERTIME_AMOUNT_CHANGED' }));
    const outcome = await payOvertimeWithRazorpay(context, input);
    expect(outcome.kind).toBe('order-failed');
    expect(checkout).not.toHaveBeenCalled();
  });
});
