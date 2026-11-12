import type { PaymentDialogSpec } from '../payment-dialog-spec';
import type { RequestFailure } from '../request-failure';
import type { TopupFlowOutcome } from './topup-flow';

const FAILED_TITLE = 'wallet.paymentFailed';
const GENERIC_MESSAGE = 'wallet.dialog.failedGenericMessage';
const NO_CONNECTION_MESSAGE = 'wallet.dialog.noConnectionMessage';

/** The words from Razorpay or the server win; with none, the general line is shown. */
function failedWithWords(messageText: string | null): PaymentDialogSpec {
  return {
    tone: 'error',
    titleKey: FAILED_TITLE,
    messageKey: messageText === null ? GENERIC_MESSAGE : null,
    messageText,
  };
}

/** No order means no payment window opened, so no money moved, even if the answer was lost. */
function orderFailure(failure: RequestFailure): PaymentDialogSpec {
  if (failure.kind === 'connection-dropped') {
    return { tone: 'error', titleKey: FAILED_TITLE, messageKey: NO_CONNECTION_MESSAGE, messageText: null };
  }
  return failedWithWords(failure.message);
}

/**
 * The dialog for a top-up that did not go through. Returns null when there is nothing to say: the person closed
 * the payment window (their choice, not a failure), or the payment was taken, which the confirming dialog
 * reports instead (see topupConfirmationStatus).
 */
export function topupFailureDialog(outcome: TopupFlowOutcome): PaymentDialogSpec | null {
  switch (outcome.kind) {
    case 'payment-failed':
      return failedWithWords(outcome.description);
    case 'order-failed':
      return orderFailure(outcome.failure);
    case 'credited':
    case 'credit-pending':
    case 'cancelled':
      return null;
  }
}

/** How the confirming dialog ends: "Money added", or "Top-up processing" when the wallet has not shown it yet. */
export type TopupConfirmationStatus = 'success' | 'error';

/** Null when no payment was taken, so there is nothing to confirm. */
export function topupConfirmationStatus(outcome: TopupFlowOutcome): TopupConfirmationStatus | null {
  switch (outcome.kind) {
    case 'credited':
      return 'success';
    case 'credit-pending':
      return 'error';
    case 'cancelled':
    case 'payment-failed':
    case 'order-failed':
      return null;
  }
}
