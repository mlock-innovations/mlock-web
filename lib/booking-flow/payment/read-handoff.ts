import { couponToApply } from '@/lib/money-flow/pricing/coupon';
import type { PaymentHandoff } from '../payment-route';
import { readHasPhone } from '../has-phone';
import { readSelection } from '../selection';

const WHOLE_MINUTES = /^[1-9]\d{0,5}$/;

/**
 * Reads what the duration page sent: the locker, the length, whether a phone is going in, and a coupon if one
 * was confirmed. Anything missing or unreadable makes the whole thing null and the page says the link is
 * incomplete, because a booking must never be made from a guess. There is no price here on purpose: the
 * payment page asks the server for it.
 */
export function readPaymentHandoff(get: (key: string) => string | null): PaymentHandoff | null {
  const selection = readSelection(get);
  const hasPhone = readHasPhone(get);
  const minutesText = get('durationMinutes');
  if (selection === null || hasPhone === null || minutesText === null || !WHOLE_MINUTES.test(minutesText)) return null;
  const couponText = get('couponCode');
  return {
    selection,
    durationMinutes: Number(minutesText),
    hasPhone,
    couponCode: couponText === null ? null : couponToApply(couponText),
  };
}
