import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { IoCheckmarkCircleOutline, IoCloseCircleOutline, IoTimeOutline } from 'react-icons/io5';
import '@/lib/i18n';
import { paymentDialogOptions } from '@/components/dialogs/payment-dialog-options';
import { razorpayOutcomeDialog, walletOutcomeDialog } from '@/lib/money-flow/dues/outcome-dialog';
import type { DueDialogSpec } from '@/lib/money-flow/dues/outcome-dialog';

const t = i18next.t.bind(i18next);

describe('paymentDialogOptions', () => {
  it('shows a success dialog with a green tick', () => {
    const options = paymentDialogOptions(walletOutcomeDialog({ kind: 'paid' }), t);
    expect(options).toEqual({
      title: 'Charge paid',
      message: 'This charge has been paid from your wallet.',
      icon: IoCheckmarkCircleOutline,
      iconColor: '#16a34a',
      iconBg: '#f0fdf4',
    });
  });

  it('shows a neutral clock for "payment received" and "check your charges"', () => {
    const received = paymentDialogOptions(razorpayOutcomeDialog({ kind: 'received-pending' }) as DueDialogSpec, t);
    expect(received.title).toBe('Payment received');
    expect(received.icon).toBe(IoTimeOutline);
    expect(received.iconColor).toBe('#64748b');
    expect(received.iconBg).toBe('#f1f5f9');

    const check = paymentDialogOptions(walletOutcomeDialog({ kind: 'failed', failure: { kind: 'connection-dropped', message: null, code: null, outcomeUnknown: true } }), t);
    expect(check.title).toBe('Check your charges');
    expect(check.icon).toBe(IoTimeOutline);
  });

  it('shows a red cross for a failure', () => {
    const options = paymentDialogOptions(razorpayOutcomeDialog({ kind: 'payment-failed', description: null }) as DueDialogSpec, t);
    expect(options.title).toBe('Payment failed');
    expect(options.message).toBe('Something went wrong. Please try again.');
    expect(options.icon).toBe(IoCloseCircleOutline);
    expect(options.iconColor).toBe('#dc2626');
    expect(options.iconBg).toBe('#fef2f2');
  });

  it('prefers the words from Razorpay or the server over the general message', () => {
    const options = paymentDialogOptions(razorpayOutcomeDialog({ kind: 'payment-failed', description: 'Card declined by bank' }) as DueDialogSpec, t);
    expect(options.message).toBe('Card declined by bank');
  });

  it('shows no message line when there is none to show', () => {
    const spec: DueDialogSpec = { tone: 'error', titleKey: 'dues.dialog.failedTitle', messageKey: null, messageText: null };
    expect(paymentDialogOptions(spec, t).message).toBeUndefined();
  });
});
