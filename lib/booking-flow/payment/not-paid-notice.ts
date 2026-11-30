import type { PayOutcome } from './pay-for-booking';

type NotPaidOutcome = Extract<PayOutcome, { kind: 'not-paid' | 'release-unconfirmed' }>;

export interface NotPaidNotice {
  readonly messageKey: 'payment.notPaidDismissedMsg' | 'payment.notPaidFailedMsg' | 'payment.releaseUnconfirmedMsg';
  /** The bank's reason. Only given when the booking was released and the bank said why. */
  readonly reason: string | null;
}

/**
 * What the customer is told when a payment did not complete. The wording never says the locker was released
 * unless the server confirmed it: when the cancel could not be confirmed, the message says exactly that.
 */
export function notPaidNotice(outcome: NotPaidOutcome): NotPaidNotice {
  if (outcome.kind === 'release-unconfirmed') return { messageKey: 'payment.releaseUnconfirmedMsg', reason: null };
  if (outcome.dismissed) return { messageKey: 'payment.notPaidDismissedMsg', reason: null };
  return { messageKey: 'payment.notPaidFailedMsg', reason: outcome.description };
}
