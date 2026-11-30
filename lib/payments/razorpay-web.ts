import type { CheckoutRequest, CheckoutResult } from './checkout-types';
import { loadRazorpayScript } from './load-razorpay-script';

interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', handler: (response: { error?: { description?: string } }) => void): void;
}

export type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

/** The two things that touch the real page, replaceable in tests. */
export interface RazorpayWebDeps {
  readonly load?: () => Promise<void>;
  readonly getConstructor?: () => RazorpayConstructor | undefined;
}

const FAILED: CheckoutResult = { status: 'failed', description: null };

function windowConstructor(): RazorpayConstructor | undefined {
  return (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
}

/**
 * Opens Razorpay's payment window and says how it ended: paid, cancelled or failed. It never throws.
 *
 * Razorpay's web window stays open after a failed payment so the person can try another card, so a failed
 * attempt is NOT the end. We only decide "failed" or "cancelled" when the window is closed, and a payment
 * made on a later try still counts as paid.
 */
export async function openRazorpayCheckout(
  request: CheckoutRequest,
  keyId: string,
  deps: RazorpayWebDeps = {},
): Promise<CheckoutResult> {
  const load = deps.load ?? loadRazorpayScript;
  const getConstructor = deps.getConstructor ?? windowConstructor;

  try {
    await load();
  } catch {
    return FAILED;
  }
  const Razorpay = getConstructor();
  if (!Razorpay) return FAILED;

  return new Promise<CheckoutResult>((resolve) => {
    let settled = false;
    let failureSeen = false;
    let failureDescription: string | null = null;

    const finish = (result: CheckoutResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    try {
      const instance = new Razorpay({
        key: keyId,
        amount: request.amountPaise,
        currency: 'INR',
        name: 'MLock',
        description: request.description,
        order_id: request.orderId,
        prefill: request.prefill ?? {},
        theme: { color: '#0f172a' },
        handler: (response: { razorpay_payment_id?: string }) => {
          finish({ status: 'paid', paymentId: response.razorpay_payment_id ?? null });
        },
        modal: {
          ondismiss: () => {
            finish(failureSeen ? { status: 'failed', description: failureDescription } : { status: 'cancelled' });
          },
        },
      });
      instance.on('payment.failed', (response) => {
        failureSeen = true;
        failureDescription = response.error?.description ?? null;
      });
      instance.open();
    } catch {
      finish(FAILED);
    }
  });
}
