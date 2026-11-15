const SETTING = 'NEXT_PUBLIC_RAZORPAY_KEY_ID';
const KEY_ID_PATTERN = /^rzp_(test|live)_[A-Za-z0-9]+$/;

/**
 * Turns the raw Razorpay key id setting into a clean key, or stops with a clear message. The key id is
 * public by design (it identifies the shop, it cannot take money), but a mistyped one would fail
 * confusingly inside Razorpay's own window, so it is checked here. The value is never repeated in a message.
 */
export function readRazorpayKeyId(raw: string | undefined): string {
  const value = raw?.trim() ?? '';
  if (value === '') {
    throw new Error(
      `${SETTING} is not set. Add the Razorpay key id (it starts with rzp_test_ or rzp_live_) to the web app's environment settings.`,
    );
  }
  if (!KEY_ID_PATTERN.test(value)) {
    throw new Error(`${SETTING} is not a Razorpay key id. It must look like rzp_test_... or rzp_live_...`);
  }
  return value;
}
