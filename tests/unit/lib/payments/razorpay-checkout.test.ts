import { describe, expect, it, vi } from 'vitest';
import { createCheckout } from '@/lib/payments/razorpay-checkout';
import type { CheckoutEnvironment, RazorpayOptions, RazorpayInstance } from '@/lib/payments/razorpay-checkout';

const request = { orderId: 'order_1', amountPaise: 8000, description: 'MLock Locker Booking — Medium', prefill: { email: 'a@b.c', contact: '+911234567890', name: 'Asha' } };

/** A fake Razorpay that records how it was built and lets the test play what the person does. */
function fakeEnvironment(options: { loads?: boolean; throwsOnOpen?: boolean } = {}) {
  const state: { options: RazorpayOptions | null; failedHandler: ((response: { error?: { description?: string } }) => void) | null; opened: number } = {
    options: null,
    failedHandler: null,
    opened: 0,
  };
  class FakeRazorpay implements RazorpayInstance {
    constructor(opts: RazorpayOptions) {
      state.options = opts;
    }
    on(event: string, handler: (response: { error?: { description?: string } }) => void): void {
      if (event === 'payment.failed') state.failedHandler = handler;
    }
    open(): void {
      state.opened += 1;
      if (options.throwsOnOpen === true) throw new Error('bad options');
    }
  }
  const environment: CheckoutEnvironment = {
    loadScript: vi.fn(async () => {
      if (options.loads === false) throw new Error('offline');
    }),
    getRazorpay: () => (options.loads === false ? undefined : FakeRazorpay),
  };
  return { environment, state };
}

describe('createCheckout', () => {
  it('opens the window for exactly the order and amount asked for', async () => {
    const { environment, state } = fakeEnvironment();
    const pending = createCheckout('rzp_test_key', environment)(request);
    await Promise.resolve();
    await vi.waitFor(() => expect(state.opened).toBe(1));
    expect(state.options).toMatchObject({
      key: 'rzp_test_key',
      amount: 8000,
      currency: 'INR',
      name: 'MLock',
      description: 'MLock Locker Booking — Medium',
      order_id: 'order_1',
      prefill: { email: 'a@b.c', contact: '+911234567890', name: 'Asha' },
      theme: { color: '#0f172a' },
    });
    state.options?.handler({ razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_1', razorpay_signature: 's' });
    await expect(pending).resolves.toEqual({ status: 'paid', paymentId: 'pay_1' });
  });

  it('reports "cancelled" when the person closes the window without paying', async () => {
    const { environment, state } = fakeEnvironment();
    const pending = createCheckout('k', environment)(request);
    await vi.waitFor(() => expect(state.opened).toBe(1));
    state.options?.modal?.ondismiss?.();
    await expect(pending).resolves.toEqual({ status: 'cancelled' });
  });

  it('does NOT give up when one attempt fails: the window stays open for another try', async () => {
    const { environment, state } = fakeEnvironment();
    let settled = false;
    const pending = createCheckout('k', environment)(request).then((result) => {
      settled = true;
      return result;
    });
    await vi.waitFor(() => expect(state.opened).toBe(1));
    state.failedHandler?.({ error: { description: 'Card declined' } });
    await Promise.resolve();
    await Promise.resolve();
    expect(settled).toBe(false);
    state.options?.handler({ razorpay_payment_id: 'pay_2', razorpay_order_id: 'order_1', razorpay_signature: 's' });
    await expect(pending).resolves.toEqual({ status: 'paid', paymentId: 'pay_2' });
  });

  it('reports "failed" with the reason when the window is closed after a failed attempt', async () => {
    const { environment, state } = fakeEnvironment();
    const pending = createCheckout('k', environment)(request);
    await vi.waitFor(() => expect(state.opened).toBe(1));
    state.failedHandler?.({ error: { description: 'Card declined' } });
    state.options?.modal?.ondismiss?.();
    await expect(pending).resolves.toEqual({ status: 'failed', description: 'Card declined' });
  });

  it('answers only once, whatever happens afterwards', async () => {
    const { environment, state } = fakeEnvironment();
    const pending = createCheckout('k', environment)(request);
    await vi.waitFor(() => expect(state.opened).toBe(1));
    state.options?.handler({ razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_1', razorpay_signature: 's' });
    state.options?.modal?.ondismiss?.();
    await expect(pending).resolves.toEqual({ status: 'paid', paymentId: 'pay_1' });
  });

  it('reports "failed" when the payment script cannot be loaded', async () => {
    const { environment } = fakeEnvironment({ loads: false });
    await expect(createCheckout('k', environment)(request)).resolves.toEqual({ status: 'failed', description: null });
  });

  it('reports "failed" when the window cannot be opened', async () => {
    const { environment } = fakeEnvironment({ throwsOnOpen: true });
    await expect(createCheckout('k', environment)(request)).resolves.toEqual({ status: 'failed', description: null });
  });

  it('reports "failed", and opens nothing, when there is no shop key', async () => {
    const { environment, state } = fakeEnvironment();
    await expect(createCheckout('', environment)(request)).resolves.toEqual({ status: 'failed', description: null });
    expect(state.opened).toBe(0);
  });
});
