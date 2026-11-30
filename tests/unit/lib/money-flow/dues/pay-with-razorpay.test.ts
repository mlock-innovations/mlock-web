import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import type { CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { payDueWithRazorpay } from '@/lib/money-flow/dues/pay-with-razorpay';
import { fakeApi } from '../test-helpers';
import { rawDue, rawHistory } from './fixtures';

const order = (overrides: Record<string, unknown> = {}) => ({
  success: true,
  data: { razorpay_order_id: 'order_1', amount_paise: 2000, currency: 'INR', booking_due_id: 'd1', ...overrides },
});

function setup() {
  const { api, post, get } = fakeApi();
  const checkout = vi.fn<(request: CheckoutRequest) => Promise<CheckoutResult>>();
  const onConfirming = vi.fn<() => void>();
  const sleep = vi.fn<(ms: number) => Promise<void>>(async () => undefined);
  const context = { api, token: 'tok', checkout, onConfirming, sleep };
  return { context, post, get, checkout, onConfirming };
}

const cleared = () => rawHistory([rawDue({ id: 'd1', status: 'cleared' })]);
const stillPending = () => rawHistory([rawDue({ id: 'd1', status: 'pending' })]);

describe('payDueWithRazorpay', () => {
  it('asks the server for an order for that charge', async () => {
    const { context, post, checkout, get } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    get.mockResolvedValue(cleared());
    await payDueWithRazorpay(context, { dueId: 'd1' });
    expect(post).toHaveBeenCalledWith('/api/v1/wallet/dues/pay/initiate', { booking_due_id: 'd1' }, 'tok');
  });

  it('opens the payment window for the order and amount the server made', async () => {
    const { context, post, checkout, get } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    get.mockResolvedValue(cleared());
    await payDueWithRazorpay(context, { dueId: 'd1', prefill: { contact: '+911234567890' } });
    expect(checkout).toHaveBeenCalledWith({
      orderId: 'order_1',
      amountPaise: 2000,
      description: 'MLock outstanding charge',
      prefill: { contact: '+911234567890' },
    });
  });

  it('after a payment, tells the screen it is confirming, then says cleared', async () => {
    const { context, post, checkout, get, onConfirming } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    get.mockResolvedValueOnce(stillPending()).mockResolvedValueOnce(cleared());
    await expect(payDueWithRazorpay(context, { dueId: 'd1' })).resolves.toEqual({ kind: 'cleared' });
    expect(onConfirming).toHaveBeenCalledTimes(1);
  });

  it('says the payment was received when the server has not cleared the charge yet', async () => {
    const { context, post, checkout, get } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    get.mockResolvedValue(stillPending());
    await expect(payDueWithRazorpay(context, { dueId: 'd1' })).resolves.toEqual({ kind: 'received-pending' });
    expect(get).toHaveBeenCalledTimes(15);
  });

  it('reports a closed window as cancelled, and does not wait for anything', async () => {
    const { context, post, checkout, get, onConfirming } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'cancelled' });
    await expect(payDueWithRazorpay(context, { dueId: 'd1' })).resolves.toEqual({ kind: 'cancelled' });
    expect(get).not.toHaveBeenCalled();
    expect(onConfirming).not.toHaveBeenCalled();
  });

  it('reports a failed payment with its reason', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'failed', description: 'Card declined' });
    await expect(payDueWithRazorpay(context, { dueId: 'd1' })).resolves.toEqual({
      kind: 'payment-failed',
      description: 'Card declined',
    });
  });

  it('treats a payment window that crashes as a failed payment', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockRejectedValue(new Error('boom'));
    await expect(payDueWithRazorpay(context, { dueId: 'd1' })).resolves.toEqual({
      kind: 'payment-failed',
      description: null,
    });
  });

  it('never opens a payment window when the server refuses the order', async () => {
    const { context, post, checkout } = setup();
    post.mockRejectedValue(new ApiError(400, 'Already paid', null, { code: 'VALIDATION_ERROR' }));
    const outcome = await payDueWithRazorpay(context, { dueId: 'd1' });
    expect(outcome).toMatchObject({ kind: 'order-failed', failure: { message: 'Already paid' } });
    expect(checkout).not.toHaveBeenCalled();
  });

  it('never opens a payment window for an order made for a different charge', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order({ booking_due_id: 'other' }));
    expect(await payDueWithRazorpay(context, { dueId: 'd1' })).toMatchObject({ kind: 'order-failed' });
    expect(checkout).not.toHaveBeenCalled();
  });

  it('hands each fresh list to the screen while waiting', async () => {
    const { context, post, checkout, get } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    get.mockResolvedValue(cleared());
    const onHistory = vi.fn<(history: unknown) => void>();
    await payDueWithRazorpay({ ...context, onHistory }, { dueId: 'd1' });
    expect(onHistory).toHaveBeenCalledTimes(1);
  });
});
