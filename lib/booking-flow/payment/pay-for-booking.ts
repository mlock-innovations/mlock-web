import { ApiError } from '@/lib/api-error';
import type { Api } from '@/lib/create-api';
import { describeBookingFailure } from '@/lib/money-flow/booking-errors';
import type { BookingFailure } from '@/lib/money-flow/booking-errors';
import { isRecord } from '@/lib/money-flow/read-helpers';
import type { Sleep } from '@/lib/money-flow/sleep';
import type { PaymentMethod } from '@/lib/money-flow/types';
import type { CheckoutPrefill, CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { createBooking } from './create-booking';
import type { BookingRequest } from './create-booking';
import { CANCEL_REASON_CUSTOMER, CANCEL_REASON_NOT_PAID, cancelFailureAction, classifyBookingStatus } from './payment-recovery';
import type { HeldBookingState } from './payment-recovery';

export interface PayContext {
  readonly api: Pick<Api, 'get' | 'post'>;
  readonly token: string;
  /** Opens the payment window; already bound to the shop key. */
  readonly checkout: (request: CheckoutRequest) => Promise<CheckoutResult>;
  readonly sleep?: Sleep;
  readonly now?: () => Date;
}

export interface PayInput {
  readonly request: BookingRequest;
  readonly method: PaymentMethod;
  /** The price the person was shown. The payment window only opens for exactly this amount. */
  readonly shownAmountPaise: number;
  readonly lockerName: string;
  readonly idempotencyKey: string;
  readonly prefill?: CheckoutPrefill;
}

/**
 * What the screen needs to know about a payment that did not complete. "dismissed" is true when the window was
 * simply closed, false when a payment was tried and failed ("description" may then say why).
 */
export interface NotPaidDetails {
  readonly bookingId: string;
  readonly dismissed: boolean;
  readonly description: string | null;
}

/**
 * How one press on Pay ended.
 * - confirmed: paid, the booking is the customer's.
 * - not-paid: the payment did not complete. The booking is cancelled and the locker is free, so Pay starts afresh.
 * - release-unconfirmed: the payment did not complete but the cancel could not be confirmed (offline, server error).
 *   The server frees the locker by itself after the payment window, and a new Pay replaces the old booking.
 * - price-changed, no-order: the booking was made but could not be paid; "released" says whether it was let go.
 * - booking-failed: the booking could not be made, for example because the locker was taken.
 */
export type PayOutcome =
  | { readonly kind: 'confirmed'; readonly bookingId: string }
  | ({ readonly kind: 'not-paid' } & NotPaidDetails)
  | ({ readonly kind: 'release-unconfirmed' } & NotPaidDetails)
  | { readonly kind: 'price-changed'; readonly newAmountPaise: number; readonly released: boolean }
  | { readonly kind: 'no-order'; readonly released: boolean }
  | { readonly kind: 'booking-failed'; readonly failure: BookingFailure };

/** What the server says about a booking's payment state. A failed read is "unknown", never a guess. */
export async function checkHeldBooking(api: Pick<Api, 'get'>, token: string, bookingId: string): Promise<HeldBookingState> {
  try {
    const response = await api.get<unknown>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`, token);
    const data = isRecord(response) ? response['data'] : null;
    const booking = isRecord(data) ? data['booking'] : null;
    return classifyBookingStatus(isRecord(booking) ? booking['status'] : null);
  } catch {
    return 'unknown';
  }
}

/**
 * Lets an unpaid booking go, for the cases where nobody could ever pay for it (no payment order, or the price
 * changed). A refusal (409) means it is no longer waiting for payment, which is what was wanted. Any other
 * failure means we cannot say it was released, and the screen says so.
 */
async function release(api: Pick<Api, 'post'>, token: string, bookingId: string, reason: string): Promise<boolean> {
  try {
    await api.post(`/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`, { reason }, token);
    return true;
  } catch (error) {
    return error instanceof ApiError && error.status === 409;
  }
}

/**
 * Cancels an unpaid booking and frees its locker. Used when the customer presses "Cancel booking" and when a
 * payment did not complete. Returns 'cancelled' when the booking is released, 'paid' when it turned out to be
 * paid (so it must NOT be treated as cancelled), and 'failed' when we cannot say, so the screen never claims
 * what is not true.
 */
export async function cancelHeldBooking(
  api: Pick<Api, 'get' | 'post'>,
  token: string,
  bookingId: string,
  reason: string = CANCEL_REASON_CUSTOMER,
  paymentAbandoned = false,
): Promise<'cancelled' | 'paid' | 'failed'> {
  try {
    // paymentAbandoned tells the server the payment window ended without payment, so it closes the booking as a
    // system closure and a payment that still arrives late can bring the booking back.
    const body = paymentAbandoned ? { reason, paymentAbandoned: true } : { reason };
    await api.post(`/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`, body, token);
    return 'cancelled';
  } catch (error) {
    const status = error instanceof ApiError ? error.status : null;
    if (cancelFailureAction(status) === 'tell_user') return 'failed';
    const state = await checkHeldBooking(api, token, bookingId);
    if (state === 'paid') return 'paid';
    return state === 'ended' ? 'cancelled' : 'failed';
  }
}

type NotPaid = Exclude<CheckoutResult, { status: 'paid' }>;

/**
 * The payment window closed without a payment we know of. Cancel the booking so the locker is free at once.
 * The server decides: if the money was taken after all, the booking is confirmed and never cancelled.
 */
async function settleAfterWindow(
  context: Pick<PayContext, 'api' | 'token'>,
  bookingId: string,
  result: NotPaid,
): Promise<Extract<PayOutcome, { kind: 'confirmed' | 'not-paid' | 'release-unconfirmed' }>> {
  const details = {
    bookingId,
    dismissed: result.status === 'cancelled',
    description: result.status === 'failed' ? result.description : null,
  };
  // Look first: a booking that is already paid is never sent a cancel, and one that already ended needs none.
  const state = await checkHeldBooking(context.api, context.token, bookingId);
  if (state === 'paid') return { kind: 'confirmed', bookingId };
  if (state === 'ended') return { kind: 'not-paid', ...details };
  const answer = await cancelHeldBooking(context.api, context.token, bookingId, CANCEL_REASON_NOT_PAID, true);
  if (answer === 'paid') return { kind: 'confirmed', bookingId };
  if (answer === 'cancelled') return { kind: 'not-paid', ...details };
  return { kind: 'release-unconfirmed', ...details };
}

async function openWindow(checkout: PayContext['checkout'], request: CheckoutRequest): Promise<CheckoutResult> {
  try {
    return await checkout(request);
  } catch {
    return { status: 'failed', description: null };
  }
}

/**
 * One tap on Pay, following the phone app. Make the booking (safe to repeat, see createBooking). The server checks
 * that the locker is free and claims it in the same step. Paid from the wallet, or already paid: confirmed. Paid
 * by card or UPI: open the payment window for the server's order. If it does not end in a payment, the booking is
 * cancelled and the locker freed at once (see settleAfterWindow), so the next Pay starts from scratch.
 *
 * Two deliberate differences from the phone app, both so a person is never charged for something they did not
 * agree to: the window does not open when the server's price differs from the one shown (the booking is
 * released instead), and a booking with no order to pay is released rather than left waiting.
 */
export async function payForBooking(context: PayContext, input: PayInput): Promise<PayOutcome> {
  const { api, token, checkout } = context;

  let created;
  try {
    created = await createBooking(api, token, input.request, input.idempotencyKey, { sleep: context.sleep, now: context.now });
  } catch (error) {
    return { kind: 'booking-failed', failure: describeBookingFailure(error) };
  }
  const bookingId = created.booking.id;

  if (input.method === 'wallet' || created.booking.status !== 'pending') return { kind: 'confirmed', bookingId };

  const orderId = created.razorpayOrderId;
  if (orderId === null) {
    return { kind: 'no-order', released: await release(api, token, bookingId, 'Payment could not be started') };
  }
  if (created.totalPaise !== input.shownAmountPaise) {
    const released = await release(api, token, bookingId, 'Price changed before payment');
    return { kind: 'price-changed', newAmountPaise: created.totalPaise, released };
  }

  const result = await openWindow(checkout, {
    orderId,
    amountPaise: created.totalPaise,
    description: `MLock Locker Booking — ${input.lockerName}`,
    prefill: input.prefill,
  });
  if (result.status === 'paid') return { kind: 'confirmed', bookingId };

  return settleAfterWindow(context, bookingId, result);
}
