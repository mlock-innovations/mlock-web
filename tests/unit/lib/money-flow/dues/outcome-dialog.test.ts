import { describe, expect, it } from 'vitest';
import { razorpayOutcomeDialog, walletOutcomeDialog } from '@/lib/money-flow/dues/outcome-dialog';
import type { RequestFailure } from '@/lib/money-flow/request-failure';

const serverFailure = (overrides: Partial<RequestFailure> = {}): RequestFailure => ({
  kind: 'server',
  message: 'Charge already paid',
  code: 'DUE_ALREADY_PAID',
  outcomeUnknown: false,
  ...overrides,
});

const droppedConnection: RequestFailure = { kind: 'connection-dropped', message: null, code: null, outcomeUnknown: true };

describe('walletOutcomeDialog', () => {
  it('says the charge was paid from the wallet', () => {
    expect(walletOutcomeDialog({ kind: 'paid' })).toEqual({
      tone: 'success',
      titleKey: 'dues.dialog.paidTitle',
      messageKey: 'dues.dialog.paidFromWalletMessage',
      messageText: null,
    });
  });

  it('shows the server’s own words when the payment is refused', () => {
    expect(walletOutcomeDialog({ kind: 'failed', failure: serverFailure() })).toEqual({
      tone: 'error',
      titleKey: 'dues.dialog.failedTitle',
      messageKey: null,
      messageText: 'Charge already paid',
    });
  });

  it('falls back to a general failure message when the server gave no words', () => {
    const dialog = walletOutcomeDialog({ kind: 'failed', failure: serverFailure({ message: null }) });
    expect(dialog.messageKey).toBe('dues.dialog.failedGenericMessage');
    expect(dialog.messageText).toBeNull();
  });

  it('says "check your charges" when the answer was lost, because the money may have moved', () => {
    const dialog = walletOutcomeDialog({ kind: 'failed', failure: droppedConnection });
    expect(dialog).toEqual({
      tone: 'info',
      titleKey: 'dues.dialog.checkTitle',
      messageKey: 'dues.dialog.checkMessage',
      messageText: null,
    });
  });

  it('also says "check your charges" for a server error whose outcome is unknown', () => {
    const dialog = walletOutcomeDialog({ kind: 'failed', failure: serverFailure({ message: 'Internal error', outcomeUnknown: true }) });
    expect(dialog.titleKey).toBe('dues.dialog.checkTitle');
    expect(dialog.messageText).toBeNull();
  });
});

describe('razorpayOutcomeDialog', () => {
  it('says the payment was received and the charge is cleared', () => {
    expect(razorpayOutcomeDialog({ kind: 'cleared' })).toEqual({
      tone: 'success',
      titleKey: 'dues.dialog.paidTitle',
      messageKey: 'dues.dialog.paidRazorpayMessage',
      messageText: null,
    });
  });

  it('says it can take a minute when the payment went through but the charge has not cleared', () => {
    expect(razorpayOutcomeDialog({ kind: 'received-pending' })).toEqual({
      tone: 'info',
      titleKey: 'dues.dialog.receivedTitle',
      messageKey: 'dues.dialog.receivedMessage',
      messageText: null,
    });
  });

  it('shows nothing when the person simply closes the payment window', () => {
    expect(razorpayOutcomeDialog({ kind: 'cancelled' })).toBeNull();
  });

  it('shows Razorpay’s own reason when the payment fails', () => {
    expect(razorpayOutcomeDialog({ kind: 'payment-failed', description: 'Card declined by bank' })).toEqual({
      tone: 'error',
      titleKey: 'dues.dialog.failedTitle',
      messageKey: null,
      messageText: 'Card declined by bank',
    });
  });

  it('falls back to a general message when Razorpay gave no reason', () => {
    const dialog = razorpayOutcomeDialog({ kind: 'payment-failed', description: null });
    expect(dialog?.messageKey).toBe('dues.dialog.failedGenericMessage');
    expect(dialog?.messageText).toBeNull();
  });

  it('is a plain failure, not "check your charges", when the order could not be made (no money moved)', () => {
    const dialog = razorpayOutcomeDialog({ kind: 'order-failed', failure: droppedConnection });
    expect(dialog).toEqual({
      tone: 'error',
      titleKey: 'dues.dialog.failedTitle',
      messageKey: 'dues.dialog.noConnectionMessage',
      messageText: null,
    });
  });

  it('shows the server’s words when the order is refused', () => {
    const dialog = razorpayOutcomeDialog({ kind: 'order-failed', failure: serverFailure({ message: 'Charge is not payable' }) });
    expect(dialog?.messageText).toBe('Charge is not payable');
    expect(dialog?.titleKey).toBe('dues.dialog.failedTitle');
  });
});
