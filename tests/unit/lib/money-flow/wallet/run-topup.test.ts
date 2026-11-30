import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import type { CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { runTopup } from '@/lib/money-flow/wallet/run-topup';
import { fakeApi } from '../test-helpers';

const order = (amount = 10000) => ({
  success: true,
  data: { razorpay_order_id: 'order_9', amount_paise: amount, currency: 'INR', wallet_id: 'w1' },
});

function setup() {
  const { api, post } = fakeApi();
  const checkout = vi.fn<(request: CheckoutRequest) => Promise<CheckoutResult>>();
  return { context: { api, token: 'tok', checkout }, post, checkout };
}

describe('runTopup', () => {
  it('asks the server for an order for exactly that amount', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    await runTopup(context, { amountPaise: 10000 });
    expect(post).toHaveBeenCalledWith('/api/v1/wallet/topup/initiate', { amount_paise: 10000 }, 'tok');
  });

  it('opens the payment window for the order and amount the server made', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    await runTopup(context, { amountPaise: 10000, prefill: { name: 'Asha' } });
    expect(checkout).toHaveBeenCalledWith({
      orderId: 'order_9',
      amountPaise: 10000,
      description: 'MLock Wallet Top-up',
      prefill: { name: 'Asha' },
    });
  });

  it('reports a payment, with the amount', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    await expect(runTopup(context, { amountPaise: 10000 })).resolves.toEqual({ kind: 'paid', amountPaise: 10000 });
  });

  it('reports a closed window as cancelled', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'cancelled' });
    await expect(runTopup(context, { amountPaise: 10000 })).resolves.toEqual({ kind: 'cancelled' });
  });

  it('reports a failed payment with its reason', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockResolvedValue({ status: 'failed', description: 'Card declined' });
    await expect(runTopup(context, { amountPaise: 10000 })).resolves.toEqual({
      kind: 'payment-failed',
      description: 'Card declined',
    });
  });

  it('treats a payment window that crashes as a failed payment', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order());
    checkout.mockRejectedValue(new Error('boom'));
    await expect(runTopup(context, { amountPaise: 10000 })).resolves.toEqual({
      kind: 'payment-failed',
      description: null,
    });
  });

  it('never opens a payment window when the server refuses the order', async () => {
    const { context, post, checkout } = setup();
    post.mockRejectedValue(new ApiError(400, 'Wallet cannot exceed 2000', null, { code: 'VALIDATION_ERROR' }));
    const outcome = await runTopup(context, { amountPaise: 10000 });
    expect(outcome).toMatchObject({ kind: 'order-failed', failure: { message: 'Wallet cannot exceed 2000' } });
    expect(checkout).not.toHaveBeenCalled();
  });

  it('never opens a payment window when there is no connection', async () => {
    const { context, post, checkout } = setup();
    post.mockRejectedValue(new ApiError(0, 'offline', undefined, { isNetwork: true }));
    const outcome = await runTopup(context, { amountPaise: 10000 });
    expect(outcome).toMatchObject({ kind: 'order-failed', failure: { kind: 'connection-dropped' } });
    expect(checkout).not.toHaveBeenCalled();
  });

  it('never opens a payment window for an answer it cannot read', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue({ success: true, data: {} });
    expect(await runTopup(context, { amountPaise: 10000 })).toMatchObject({ kind: 'order-failed' });
    expect(checkout).not.toHaveBeenCalled();
  });

  it('refuses to charge an amount different from the one asked for', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue(order(20000));
    expect(await runTopup(context, { amountPaise: 10000 })).toMatchObject({ kind: 'order-failed' });
    expect(checkout).not.toHaveBeenCalled();
  });
});
