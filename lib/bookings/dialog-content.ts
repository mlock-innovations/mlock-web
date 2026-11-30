import { formatPaise } from '@/lib/money-flow/format-paise';
import type { OvertimeReaction } from './reactions';

export type DialogMessage =
  | { readonly kind: 'key'; readonly key: string; readonly params?: Readonly<Record<string, string>> }
  | { readonly kind: 'text'; readonly text: string };

/** A dialog as text keys, so the screen can show it in the person's language. */
export interface DialogContent {
  readonly titleKey: string;
  readonly message: DialogMessage;
}

interface FailureWords {
  /** The server's own words for what went wrong, when it gave any. */
  readonly detail: string | null;
  readonly connectionDropped: boolean;
}

const key = (name: string): DialogMessage => ({ kind: 'key', key: `bookings.dialogs.${name}` });

/** A dropped connection says so; otherwise the server's own words; otherwise a plain default. */
function failureMessage(failure: FailureWords, defaultName: string): DialogMessage {
  if (failure.connectionDropped) return key('connectionDropped');
  if (failure.detail !== null && failure.detail !== '') return { kind: 'text', text: failure.detail };
  return key(defaultName);
}

export function checkedOutDialog(): DialogContent {
  return { titleKey: 'bookings.dialogs.checkedOutTitle', message: key('checkedOutMsg') };
}

/** The station reported that it could not open the door. */
export function unlockFailedDialog(): DialogContent {
  return { titleKey: 'bookings.dialogs.doorOpenFailedTitle', message: key('doorOpenFailedMsg') };
}

/** The request to open the door did not go through. */
export function unlockRequestFailedDialog(failure: FailureWords): DialogContent {
  return { titleKey: 'bookings.dialogs.doorOpenFailedTitle', message: failureMessage(failure, 'doorOpenFailedDefault') };
}

export function checkoutFailedDialog(failure: FailureWords): DialogContent {
  return { titleKey: 'bookings.dialogs.checkoutFailedTitle', message: failureMessage(failure, 'checkoutFailedDefault') };
}

/** The dialog to show after an overtime payment attempt, or null when nothing needs saying. */
export function overtimeNoticeDialog(reaction: OvertimeReaction): DialogContent | null {
  switch (reaction.notice) {
    case null:
      return null;
    case 'insufficient-balance':
      return { titleKey: 'bookings.dialogs.insufficientTitle', message: key('insufficientMsg') };
    case 'not-confirmed':
      return { titleKey: 'bookings.dialogs.notConfirmedTitle', message: key('notConfirmedMsg') };
    case 'checkout-delayed':
      return { titleKey: 'bookings.dialogs.checkoutDelayedTitle', message: key('checkoutDelayedMsg') };
    case 'amount-changed':
      return {
        titleKey: 'bookings.dialogs.amountChangedTitle',
        message: { kind: 'key', key: 'bookings.dialogs.amountChangedMsg', params: { amount: formatPaise(reaction.newAmountPaise ?? 0) } },
      };
    case 'failed':
      return { titleKey: 'bookings.dialogs.paymentFailedTitle', message: failureMessage(reaction, 'paymentFailedDefault') };
  }
}
