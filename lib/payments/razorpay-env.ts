import { readRazorpayKeyId } from './read-razorpay-key-id';

// Read when a payment starts, not when the app loads, so a missing key shows a clear message on the payment
// screen instead of breaking every page. The setting is written out in full on purpose: Next.js only fills
// in NEXT_PUBLIC_ values it can see spelled out like this.
export function getRazorpayKeyId(): string {
  return readRazorpayKeyId(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);
}
