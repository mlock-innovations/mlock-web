import type { PaymentDialogSpec } from '../payment-dialog-spec';
import type { RequestFailure } from '../request-failure';
import type { PayDueRazorpayOutcome } from './pay-with-razorpay';
import type { PayDueWithWalletOutcome } from './pay-with-wallet';

/**
 * What the screen shows after a payment attempt. The wording comes from the text dictionary: the screen
 * translates `titleKey` and `messageKey`. `messageText` is the server's or Razorpay's own words, shown instead
 * of `messageKey` when there are any. `tone` picks the icon and colour.
 */
export type DueDialogSpec = PaymentDialogSpec;

const PAID_TITLE = 'dues.dialog.paidTitle';
const FAILED_TITLE = 'dues.dialog.failedTitle';

function failedWithWords(messageText: string | null): DueDialogSpec {
  return {
    tone: 'error',
    titleKey: FAILED_TITLE,
    messageKey: messageText === null ? 'dues.dialog.failedGenericMessage' : null,
    messageText,
  };
}

/** A failed request where we know nothing was paid: say why, in the server's words when it gave any. */
function plainFailure(failure: RequestFailure): DueDialogSpec {
  if (failure.kind === 'connection-dropped') {
    return { tone: 'error', titleKey: FAILED_TITLE, messageKey: 'dues.dialog.noConnectionMessage', messageText: null };
  }
  return failedWithWords(failure.message);
}

/**
 * After paying a charge from the wallet. If the answer was lost, the money may have moved, so the screen
 * says "check your charges" rather than "payment failed".
 */
export function walletOutcomeDialog(outcome: PayDueWithWalletOutcome): DueDialogSpec {
  if (outcome.kind === 'paid') {
    return { tone: 'success', titleKey: PAID_TITLE, messageKey: 'dues.dialog.paidFromWalletMessage', messageText: null };
  }
  if (outcome.failure.outcomeUnknown) {
    return { tone: 'info', titleKey: 'dues.dialog.checkTitle', messageKey: 'dues.dialog.checkMessage', messageText: null };
  }
  return plainFailure(outcome.failure);
}

/**
 * After paying a charge with Razorpay. Returns null when the person only closed the payment window: that is
 * their choice, not a failure, so nothing is shown.
 */
export function razorpayOutcomeDialog(outcome: PayDueRazorpayOutcome): DueDialogSpec | null {
  switch (outcome.kind) {
    case 'cleared':
      return { tone: 'success', titleKey: PAID_TITLE, messageKey: 'dues.dialog.paidRazorpayMessage', messageText: null };
    case 'received-pending':
      return { tone: 'info', titleKey: 'dues.dialog.receivedTitle', messageKey: 'dues.dialog.receivedMessage', messageText: null };
    case 'cancelled':
      return null;
    case 'payment-failed':
      return failedWithWords(outcome.description);
    case 'order-failed':
      // No order means no payment window opened, so no money moved, even if the answer was lost.
      return plainFailure(outcome.failure);
  }
}
