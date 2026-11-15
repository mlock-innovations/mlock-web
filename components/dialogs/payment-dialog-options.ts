import type { TFunction } from 'i18next';
import { IoCheckmarkCircleOutline, IoCloseCircleOutline, IoTimeOutline } from 'react-icons/io5';
import type { DialogOptions } from '@/components/dialogs/AppDialog';
import type { PaymentDialogSpec } from '@/lib/money-flow/payment-dialog-spec';

// The same icons and colours the phone app uses: green tick for success, a neutral clock for "wait / check",
// a red cross for a failure.
const LOOKS = {
  success: { icon: IoCheckmarkCircleOutline, iconColor: '#16a34a', iconBg: '#f0fdf4' },
  info: { icon: IoTimeOutline, iconColor: '#64748b', iconBg: '#f1f5f9' },
  error: { icon: IoCloseCircleOutline, iconColor: '#dc2626', iconBg: '#fef2f2' },
} as const;

/**
 * Turns the result of a payment attempt into the options for the app's dialog. Words that came from Razorpay
 * or the server win over the general message; with neither, no message line is shown.
 */
export function paymentDialogOptions(spec: PaymentDialogSpec, t: TFunction): DialogOptions {
  const message = spec.messageText ?? (spec.messageKey === null ? undefined : t(spec.messageKey));
  return { title: t(spec.titleKey), message, ...LOOKS[spec.tone] };
}
