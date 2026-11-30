const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

let pending: Promise<void> | null = null;

function isRazorpayLoaded(): boolean {
  return typeof (window as unknown as { Razorpay?: unknown }).Razorpay === 'function';
}

/**
 * Adds Razorpay's checkout script to the page, once. Calls that overlap share one download, and a failed
 * download is cleaned up so a later call can try again.
 */
export function loadRazorpayScript(): Promise<void> {
  if (isRazorpayLoaded()) return Promise.resolve();
  if (pending) return pending;

  pending = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      pending = null;
      if (isRazorpayLoaded()) {
        resolve();
        return;
      }
      script.remove();
      reject(new Error('Razorpay did not start.'));
    };
    script.onerror = () => {
      pending = null;
      script.remove();
      reject(new Error('Razorpay could not be loaded.'));
    };
    document.head.appendChild(script);
  });
  return pending;
}
