/**
 * What a screen shows after a payment attempt. The wording comes from the text dictionary: the screen
 * translates `titleKey` and `messageKey`. `messageText` is the server's or Razorpay's own words, shown instead
 * of `messageKey` when there are any. `tone` picks the icon and colour.
 */
export interface PaymentDialogSpec {
  readonly tone: 'success' | 'info' | 'error';
  readonly titleKey: string;
  readonly messageKey: string | null;
  readonly messageText: string | null;
}
