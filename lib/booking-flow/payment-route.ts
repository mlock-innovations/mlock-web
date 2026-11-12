import { selectionParams } from './selection';
import type { LockerSelection } from './selection';

export interface PaymentHandoff {
  readonly selection: LockerSelection;
  readonly durationMinutes: number;
  readonly hasPhone: boolean;
  /** Only a coupon the server has confirmed for this price. Null when there is none. */
  readonly couponCode: string | null;
}

/**
 * The payment page. It carries what was chosen, never a price: the payment page asks the server for the price
 * itself, so what a person pays cannot be changed by editing the address.
 */
export function paymentHref(handoff: PaymentHandoff): string {
  const params = selectionParams(handoff.selection);
  params.set('durationMinutes', String(handoff.durationMinutes));
  params.set('hasPhone', String(handoff.hasPhone));
  if (handoff.couponCode !== null) params.set('couponCode', handoff.couponCode);
  return `/booking/payment?${params.toString()}`;
}
