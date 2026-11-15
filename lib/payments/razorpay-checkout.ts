import type { CheckoutRequest, CheckoutResult } from './checkout-types';

export interface PaymentFailedResponse {
  readonly error?: { readonly description?: string };
}

export interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (response: { razorpay_payment_id?: string; razorpay_order_id?: string; razorpay_signature?: string }) => void;
  modal?: { ondismiss?: () => void };
}

export interface RazorpayInstance {
  open(): void;
  on(event: string, handler: (response: PaymentFailedResponse) => void): void;
}

export type RazorpayConstructor = new (options: RazorpayOptions) => RazorpayInstance;

/** The browser parts of the payment window, so tests can pass fakes. */
export interface CheckoutEnvironment {
  loadScript(): Promise<void>;
  getRazorpay(): RazorpayConstructor | undefined;
}

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
let scriptLoading: Promise<void> | null = null;

function readRazorpay(): RazorpayConstructor | undefined {
  // Read by name on purpose: older pages declare their own type for window.Razorpay, and a second, different
  // declaration here would stop the project from compiling.
  const found: unknown = Reflect.get(window, 'Razorpay');
  return typeof found === 'function' ? (found as RazorpayConstructor) : undefined;
}

function loadScript(): Promise<void> {
  if (readRazorpay() !== undefined) return Promise.resolve();
  if (scriptLoading !== null) return scriptLoading;
  scriptLoading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Could not load the payment window'));
    };
    document.body.appendChild(script);
  }).finally(() => {
    scriptLoading = null;
  });
  return scriptLoading;
}

export const browserCheckoutEnvironment: CheckoutEnvironment = { loadScript, getRazorpay: readRazorpay };

/**
 * Makes sure the payment window's script is on the page, so it can open straight away later. Returns false when
 * it could not be loaded; callers use this BEFORE creating a booking, so nothing is created that cannot be paid.
 */
export async function prepareCheckout(environment: CheckoutEnvironment = browserCheckoutEnvironment): Promise<boolean> {
  try {
    await environment.loadScript();
    return environment.getRazorpay() !== undefined;
  } catch {
    return false;
  }
}

/**
 * Opens the Razorpay payment window for one order and says how it ended. The answer is "paid" only when
 * Razorpay reports a payment. A failed attempt does not end it: the person can try another card inside the
 * same window, so the answer waits for the window to be paid or closed. Only then is a failed attempt reported
 * as "failed" (with Razorpay's reason) and a plain close as "cancelled". It answers once.
 */
export function createCheckout(
  keyId: string,
  environment: CheckoutEnvironment = browserCheckoutEnvironment,
): (request: CheckoutRequest) => Promise<CheckoutResult> {
  return async (request) => {
    if (keyId === '' || !(await prepareCheckout(environment))) return { status: 'failed', description: null };
    const Razorpay = environment.getRazorpay();
    if (Razorpay === undefined) return { status: 'failed', description: null };

    return new Promise<CheckoutResult>((resolve) => {
      let settled = false;
      let lastFailure: string | null = null;
      let sawFailure = false;
      const finish = (result: CheckoutResult): void => {
        if (settled) return;
        settled = true;
        resolve(result);
      };
      try {
        const rzp = new Razorpay({
          key: keyId,
          amount: request.amountPaise,
          currency: 'INR',
          name: 'MLock',
          description: request.description,
          order_id: request.orderId,
          prefill: request.prefill,
          theme: { color: '#0f172a' },
          handler: (response) => finish({ status: 'paid', paymentId: response.razorpay_payment_id ?? null }),
          modal: {
            ondismiss: () => finish(sawFailure ? { status: 'failed', description: lastFailure } : { status: 'cancelled' }),
          },
        });
        rzp.on('payment.failed', (response) => {
          sawFailure = true;
          lastFailure = response.error?.description ?? null;
        });
        rzp.open();
      } catch {
        finish({ status: 'failed', description: null });
      }
    });
  };
}
