import { describe, expect, it } from 'vitest';
import { cardOvertimeReaction, checkoutReaction, walletOvertimeReaction } from '@/lib/bookings/reactions';
import type { RequestFailure } from '@/lib/money-flow/request-failure';

const server = (message: string | null, outcomeUnknown = false): RequestFailure => ({ kind: 'server', message, code: 'X', outcomeUnknown });
const dropped: RequestFailure = { kind: 'connection-dropped', message: null, code: 'NETWORK_UNAVAILABLE', outcomeUnknown: true };

describe('checkoutReaction', () => {
  it('refreshes the booking once checkout has started (the door is unlocking)', () => {
    expect(checkoutReaction({ kind: 'started' })).toEqual({ kind: 'refresh' });
  });

  it('asks for the overtime payment, with the amount the server named', () => {
    expect(checkoutReaction({ kind: 'overtime-required', overtimeAmountPaise: 2500 })).toEqual({ kind: 'ask-overtime', amountPaise: 2500 });
  });

  it('shows the server\'s words for a clear refusal, without refreshing', () => {
    expect(checkoutReaction({ kind: 'failed', failure: server('Close the door first') })).toEqual({
      kind: 'error',
      detail: 'Close the door first',
      connectionDropped: false,
      refresh: false,
    });
  });

  it('refreshes after a dropped connection or an unclear failure, because checkout may have started', () => {
    expect(checkoutReaction({ kind: 'failed', failure: dropped })).toEqual({ kind: 'error', detail: null, connectionDropped: true, refresh: true });
    expect(checkoutReaction({ kind: 'failed', failure: server(null, true) })).toMatchObject({ kind: 'error', refresh: true });
  });
});

describe('walletOvertimeReaction', () => {
  it('closes the sheet and refreshes after a paid overtime', () => {
    expect(walletOvertimeReaction({ kind: 'paid' })).toEqual({ closeSheet: true, refresh: true, notice: null, detail: null, connectionDropped: false, newAmountPaise: null });
  });

  it('keeps the sheet open and points to card or UPI when the wallet is short', () => {
    expect(walletOvertimeReaction({ kind: 'insufficient-balance' })).toMatchObject({ closeSheet: false, refresh: false, notice: 'insufficient-balance' });
  });

  it('keeps the sheet open with the server\'s words after a clear refusal', () => {
    expect(walletOvertimeReaction({ kind: 'failed', failure: server('Not allowed') })).toMatchObject({ closeSheet: false, refresh: false, notice: 'failed', detail: 'Not allowed' });
  });

  it('after an unclear failure, closes the sheet, refreshes and says "check your booking", so nobody pays twice', () => {
    expect(walletOvertimeReaction({ kind: 'failed', failure: dropped })).toMatchObject({ closeSheet: true, refresh: true, notice: 'not-confirmed', connectionDropped: true });
    expect(walletOvertimeReaction({ kind: 'failed', failure: server(null, true) })).toMatchObject({ closeSheet: true, refresh: true, notice: 'not-confirmed' });
  });

  it('keeps the sheet open and shows the new amount when the amount changed', () => {
    expect(walletOvertimeReaction({ kind: 'amount-changed', newAmountPaise: 280 })).toEqual({
      closeSheet: false,
      refresh: false,
      notice: 'amount-changed',
      detail: null,
      connectionDropped: false,
      newAmountPaise: 280,
    });
  });
});

describe('cardOvertimeReaction', () => {
  it('closes the sheet and refreshes when checkout has started', () => {
    expect(cardOvertimeReaction({ kind: 'checkout-started' })).toMatchObject({ closeSheet: true, refresh: true, notice: null });
  });

  it('closes the sheet, refreshes and says it can take a minute when the payment is in but checkout has not started', () => {
    expect(cardOvertimeReaction({ kind: 'received-pending' })).toMatchObject({ closeSheet: true, refresh: true, notice: 'checkout-delayed' });
  });

  it('does nothing when the person closes the payment window', () => {
    expect(cardOvertimeReaction({ kind: 'cancelled' })).toEqual({ closeSheet: false, refresh: false, notice: null, detail: null, connectionDropped: false, newAmountPaise: null });
  });

  it('keeps the sheet open and shows the card\'s own reason when the payment failed', () => {
    expect(cardOvertimeReaction({ kind: 'payment-failed', description: 'Card declined' })).toMatchObject({ closeSheet: false, notice: 'failed', detail: 'Card declined' });
    expect(cardOvertimeReaction({ kind: 'payment-failed', description: null })).toMatchObject({ notice: 'failed', detail: null });
  });

  it('keeps the sheet open and shows the new amount when the price moved', () => {
    expect(cardOvertimeReaction({ kind: 'amount-changed', newAmountPaise: 3000 })).toMatchObject({ closeSheet: false, refresh: false, notice: 'amount-changed', newAmountPaise: 3000 });
  });

  it('keeps the sheet open when the order could not be made, and refreshes only if that is unclear', () => {
    expect(cardOvertimeReaction({ kind: 'order-failed', failure: server('Try later') })).toMatchObject({ closeSheet: false, refresh: false, notice: 'failed', detail: 'Try later' });
    expect(cardOvertimeReaction({ kind: 'order-failed', failure: dropped })).toMatchObject({ closeSheet: false, refresh: true, notice: 'failed', connectionDropped: true });
  });
});
