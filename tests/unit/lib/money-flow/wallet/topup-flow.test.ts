import { describe, expect, it, vi } from 'vitest';
import type { Api } from '@/lib/create-api';
import type { Sleep } from '@/lib/money-flow/sleep';
import { VERIFY_MAX_ATTEMPTS } from '@/lib/money-flow/constants';
import { runTopupFlow } from '@/lib/money-flow/wallet/topup-flow';
import type { TopupFlowContext } from '@/lib/money-flow/wallet/topup-flow';
import type { CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';

const instantSleep: Sleep = () => Promise.resolve();

function envelope(balancePaise: number) {
  return { data: { balance_paise: balancePaise, is_locked: false, updated_at: null } };
}

interface Setup {
  context: TopupFlowContext;
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  checkout: ReturnType<typeof vi.fn>;
  onConfirming: ReturnType<typeof vi.fn>;
  onBalance: ReturnType<typeof vi.fn>;
}

function setup(overrides: { checkoutResult?: CheckoutResult; shouldStop?: () => boolean } = {}): Setup {
  const get = vi.fn();
  const post = vi.fn().mockResolvedValue({ data: { razorpay_order_id: 'order_1', amount_paise: 10000 } });
  const checkout = vi.fn<(request: CheckoutRequest) => Promise<CheckoutResult>>();
  checkout.mockResolvedValue(overrides.checkoutResult ?? { status: 'paid', paymentId: 'pay_1' });
  const onConfirming = vi.fn();
  const onBalance = vi.fn();
  const context: TopupFlowContext = {
    api: { get, post } as unknown as Pick<Api, 'get' | 'post'>,
    token: 'tok',
    checkout,
    sleep: instantSleep,
    onConfirming,
    onBalance,
    shouldStop: overrides.shouldStop,
  };
  return { context, get, post, checkout, onConfirming, onBalance };
}

const INPUT = { amountPaise: 10000, balanceBeforePaise: 5000, prefill: { email: 'a@b.com' } };

describe('runTopupFlow: paid', () => {
  it('says credited once the balance has risen, and reports what it saw', async () => {
    const { context, get, checkout, onConfirming, onBalance } = setup();
    get.mockResolvedValueOnce(envelope(5000)).mockResolvedValueOnce(envelope(15000));
    const outcome = await runTopupFlow(context, INPUT);
    expect(outcome).toEqual({ kind: 'credited', amountPaise: 10000 });
    expect(onConfirming).toHaveBeenCalledTimes(1);
    expect(onBalance).toHaveBeenCalledTimes(2);
    expect(checkout).toHaveBeenCalledWith({
      orderId: 'order_1',
      amountPaise: 10000,
      description: 'MLock Wallet Top-up',
      prefill: { email: 'a@b.com' },
    });
  });

  it('says credit-pending after the full wait when the balance never rises', async () => {
    const { context, get } = setup();
    get.mockResolvedValue(envelope(5000));
    const outcome = await runTopupFlow(context, INPUT);
    expect(outcome).toEqual({ kind: 'credit-pending', amountPaise: 10000 });
    expect(get).toHaveBeenCalledTimes(VERIFY_MAX_ATTEMPTS);
  });

  it('keeps waiting when one look at the balance fails', async () => {
    const { context, get } = setup();
    get.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(envelope(15000));
    const outcome = await runTopupFlow(context, INPUT);
    expect(outcome).toEqual({ kind: 'credited', amountPaise: 10000 });
  });

  it('makes no look at the balance once it has been told to stop', async () => {
    const { context, get } = setup({ shouldStop: () => true });
    const outcome = await runTopupFlow(context, INPUT);
    expect(get).not.toHaveBeenCalled();
    expect(outcome.kind).toBe('credit-pending');
  });
});

describe('runTopupFlow: not paid', () => {
  it('does not wait for a credit when the person closed the payment window', async () => {
    const { context, get, onConfirming } = setup({ checkoutResult: { status: 'cancelled' } });
    const outcome = await runTopupFlow(context, INPUT);
    expect(outcome).toEqual({ kind: 'cancelled' });
    expect(get).not.toHaveBeenCalled();
    expect(onConfirming).not.toHaveBeenCalled();
  });

  it('passes on Razorpay\'s reason when the payment failed, and does not wait for a credit', async () => {
    const { context, get } = setup({ checkoutResult: { status: 'failed', description: 'Card declined' } });
    const outcome = await runTopupFlow(context, INPUT);
    expect(outcome).toEqual({ kind: 'payment-failed', description: 'Card declined' });
    expect(get).not.toHaveBeenCalled();
  });

  it('says payment-failed when the payment window itself breaks', async () => {
    const { context, checkout } = setup();
    checkout.mockRejectedValue(new Error('boom'));
    const outcome = await runTopupFlow(context, INPUT);
    expect(outcome).toEqual({ kind: 'payment-failed', description: null });
  });

  it('never opens the payment window when the order could not be made', async () => {
    const { context, post, checkout } = setup();
    post.mockRejectedValue(new Error('server down'));
    const outcome = await runTopupFlow(context, INPUT);
    expect(outcome.kind).toBe('order-failed');
    expect(checkout).not.toHaveBeenCalled();
  });

  it('never opens the payment window for an amount the person did not ask for', async () => {
    const { context, post, checkout } = setup();
    post.mockResolvedValue({ data: { razorpay_order_id: 'order_1', amount_paise: 20000 } });
    const outcome = await runTopupFlow(context, INPUT);
    expect(outcome.kind).toBe('order-failed');
    expect(checkout).not.toHaveBeenCalled();
  });
});
