import { describe, expect, it } from 'vitest';
import { openRazorpayCheckout } from '@/lib/payments/razorpay-web';
import type { CheckoutRequest } from '@/lib/payments/checkout-types';

type FailedHandler = (response: { error?: { description?: string } }) => void;

interface Captured {
  options: Record<string, unknown>;
  failedHandler: FailedHandler | null;
}

function fakeRazorpay(onOpen?: (captured: Captured) => void) {
  const captured: Captured = { options: {}, failedHandler: null };
  class FakeRazorpay {
    constructor(options: Record<string, unknown>) {
      captured.options = options;
    }
    on(...args: [string, FailedHandler]) {
      captured.failedHandler = args[1];
    }
    open() {
      onOpen?.(captured);
    }
  }
  return { Ctor: FakeRazorpay, captured };
}

const paid = (captured: Captured, paymentId = 'pay_1') =>
  (captured.options['handler'] as (response: { razorpay_payment_id?: string }) => void)({ razorpay_payment_id: paymentId });
const dismiss = (captured: Captured) => (captured.options['modal'] as { ondismiss: () => void }).ondismiss();

const request: CheckoutRequest = {
  orderId: 'order_1',
  amountPaise: 4500,
  description: 'MLock Locker Booking — Medium',
  prefill: { name: 'Asha', contact: '+919999999999' },
};

function deps(Ctor: unknown) {
  return {
    load: async () => undefined,
    getConstructor: () => Ctor as never,
  };
}

describe('openRazorpayCheckout', () => {
  it('opens Razorpay with the order, the amount and the shop key', async () => {
    const { Ctor, captured } = fakeRazorpay((c) => paid(c));
    await openRazorpayCheckout(request, 'rzp_test_abc', deps(Ctor));
    expect(captured.options).toMatchObject({
      key: 'rzp_test_abc',
      amount: 4500,
      currency: 'INR',
      name: 'MLock',
      description: 'MLock Locker Booking — Medium',
      order_id: 'order_1',
      prefill: { name: 'Asha', contact: '+919999999999' },
      theme: { color: '#0f172a' },
    });
  });

  it('reports a payment', async () => {
    const { Ctor } = fakeRazorpay((c) => paid(c, 'pay_77'));
    await expect(openRazorpayCheckout(request, 'rzp_test_abc', deps(Ctor))).resolves.toEqual({
      status: 'paid',
      paymentId: 'pay_77',
    });
  });

  it('reports a window closed without paying as cancelled', async () => {
    const { Ctor } = fakeRazorpay((c) => dismiss(c));
    await expect(openRazorpayCheckout(request, 'rzp_test_abc', deps(Ctor))).resolves.toEqual({ status: 'cancelled' });
  });

  it('waits for the window to close after a failed payment, then reports the failure', async () => {
    const { Ctor } = fakeRazorpay((c) => {
      c.failedHandler?.({ error: { description: 'Card declined' } });
      dismiss(c);
    });
    await expect(openRazorpayCheckout(request, 'rzp_test_abc', deps(Ctor))).resolves.toEqual({
      status: 'failed',
      description: 'Card declined',
    });
  });

  it('lets the person pay on a second try inside the same window', async () => {
    const { Ctor } = fakeRazorpay((c) => {
      c.failedHandler?.({ error: { description: 'Card declined' } });
      paid(c, 'pay_2');
    });
    await expect(openRazorpayCheckout(request, 'rzp_test_abc', deps(Ctor))).resolves.toEqual({
      status: 'paid',
      paymentId: 'pay_2',
    });
  });

  it('reports a failure that came without a description', async () => {
    const { Ctor } = fakeRazorpay((c) => {
      c.failedHandler?.({});
      dismiss(c);
    });
    await expect(openRazorpayCheckout(request, 'rzp_test_abc', deps(Ctor))).resolves.toEqual({
      status: 'failed',
      description: null,
    });
  });

  it('ignores the window closing after a payment', async () => {
    const { Ctor } = fakeRazorpay((c) => {
      paid(c);
      dismiss(c);
    });
    await expect(openRazorpayCheckout(request, 'rzp_test_abc', deps(Ctor))).resolves.toMatchObject({ status: 'paid' });
  });

  it('reports a failure when Razorpay cannot be loaded', async () => {
    const result = await openRazorpayCheckout(request, 'rzp_test_abc', {
      load: async () => {
        throw new Error('offline');
      },
      getConstructor: () => undefined,
    });
    expect(result).toEqual({ status: 'failed', description: null });
  });

  it('reports a failure when Razorpay loaded but is not there', async () => {
    await expect(openRazorpayCheckout(request, 'rzp_test_abc', deps(undefined))).resolves.toEqual({
      status: 'failed',
      description: null,
    });
  });

  it('reports a failure when Razorpay throws while opening', async () => {
    class Broken {
      on() {}
      open() {
        throw new Error('bad options');
      }
    }
    await expect(openRazorpayCheckout(request, 'rzp_test_abc', deps(Broken))).resolves.toEqual({
      status: 'failed',
      description: null,
    });
  });
});
