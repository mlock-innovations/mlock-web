import { describe, expect, it } from 'vitest';
import type { RequestFailure } from '@/lib/money-flow/request-failure';
import { topupConfirmationStatus, topupFailureDialog } from '@/lib/money-flow/wallet/outcome-dialog';

const dropped: RequestFailure = { kind: 'connection-dropped', message: null, code: null, outcomeUnknown: true };
const refusedWithWords: RequestFailure = { kind: 'server', message: 'Wallet is locked', code: 'X', outcomeUnknown: false };
const refusedNoWords: RequestFailure = { kind: 'server', message: null, code: null, outcomeUnknown: false };

describe('topupFailureDialog', () => {
  it('shows nothing when the person closed the payment window', () => {
    expect(topupFailureDialog({ kind: 'cancelled' })).toBeNull();
  });

  it('shows nothing for a payment that was taken, whether or not the wallet shows it yet', () => {
    expect(topupFailureDialog({ kind: 'credited', amountPaise: 10000 })).toBeNull();
    expect(topupFailureDialog({ kind: 'credit-pending', amountPaise: 10000 })).toBeNull();
  });

  it('shows Razorpay\'s own words when a payment failed and it gave a reason', () => {
    expect(topupFailureDialog({ kind: 'payment-failed', description: 'Card declined' })).toEqual({
      tone: 'error',
      titleKey: 'wallet.paymentFailed',
      messageKey: null,
      messageText: 'Card declined',
    });
  });

  it('shows the general line when a payment failed with no reason', () => {
    expect(topupFailureDialog({ kind: 'payment-failed', description: null })).toEqual({
      tone: 'error',
      titleKey: 'wallet.paymentFailed',
      messageKey: 'wallet.dialog.failedGenericMessage',
      messageText: null,
    });
  });

  it('asks the person to check their connection when the order request never got through', () => {
    expect(topupFailureDialog({ kind: 'order-failed', failure: dropped })).toEqual({
      tone: 'error',
      titleKey: 'wallet.paymentFailed',
      messageKey: 'wallet.dialog.noConnectionMessage',
      messageText: null,
    });
  });

  it('shows the server\'s own words when it refused the order', () => {
    expect(topupFailureDialog({ kind: 'order-failed', failure: refusedWithWords })).toEqual({
      tone: 'error',
      titleKey: 'wallet.paymentFailed',
      messageKey: null,
      messageText: 'Wallet is locked',
    });
  });

  it('shows the general line when the server refused the order with no words', () => {
    expect(topupFailureDialog({ kind: 'order-failed', failure: refusedNoWords })).toEqual({
      tone: 'error',
      titleKey: 'wallet.paymentFailed',
      messageKey: 'wallet.dialog.failedGenericMessage',
      messageText: null,
    });
  });
});

describe('topupConfirmationStatus', () => {
  it('is success once the wallet shows the money', () => {
    expect(topupConfirmationStatus({ kind: 'credited', amountPaise: 10000 })).toBe('success');
  });

  it('is error (the "still processing" ending) when the payment was taken but the wallet has not shown it', () => {
    expect(topupConfirmationStatus({ kind: 'credit-pending', amountPaise: 10000 })).toBe('error');
  });

  it('is null when no payment was taken, because there is nothing to confirm', () => {
    expect(topupConfirmationStatus({ kind: 'cancelled' })).toBeNull();
    expect(topupConfirmationStatus({ kind: 'payment-failed', description: null })).toBeNull();
    expect(topupConfirmationStatus({ kind: 'order-failed', failure: dropped })).toBeNull();
  });
});
