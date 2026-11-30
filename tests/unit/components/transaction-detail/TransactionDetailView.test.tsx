import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/lib/i18n';
import { TransactionDetailView } from '@/components/transaction-detail/TransactionDetailView';
import { formatLongDate, formatTimeWithSeconds } from '@/lib/dates/format-detail-dates';
import { buildDetailView } from '@/lib/money-flow/detail/build-detail-view';
import type { TransactionDetail, WalletTransactionDetail } from '@/lib/money-flow/detail/types';
import type { ChargePayment, RazorpayPayment } from '@/lib/money-flow/history/types';

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

const ISO = '2026-11-08T10:15:30.000Z';

function wallet(overrides: Partial<WalletTransactionDetail> = {}): TransactionDetail {
  return {
    source: 'wallet',
    data: {
      id: '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b',
      type: 'credit_topup',
      amountPaise: 5000,
      balanceAfterPaise: 12000,
      description: 'Wallet top-up',
      referenceType: null,
      createdAt: ISO,
      walletId: 'a1b2c3d4-0000-4000-8000-000000000000',
      referenceId: null,
      ...overrides,
    },
  };
}

function payment(overrides: Partial<RazorpayPayment> = {}): TransactionDetail {
  return {
    source: 'razorpay',
    data: {
      id: 'c4d5e6f7-1111-4222-8333-444455556666',
      bookingId: 'b0b1b2b3-aaaa-4bbb-8ccc-ddddeeeeffff',
      amountPaise: 3000,
      status: 'captured',
      paymentMethod: 'upi',
      razorpayPaymentId: 'pay_Abc123',
      capturedAt: '2026-11-08T10:16:00.000Z',
      createdAt: ISO,
      ...overrides,
    },
  };
}

function charge(overrides: Partial<ChargePayment> = {}): TransactionDetail {
  return {
    source: 'charge',
    data: {
      id: 'pay-1',
      amountPaise: 3000,
      paymentMethod: 'razorpay',
      razorpayPaymentId: 'pay_Abc123',
      createdAt: ISO,
      invoiceNumber: 'INV-2026-0042',
      reason: 'overtime_shortfall',
      ...overrides,
    },
  };
}

function show(detail: TransactionDetail) {
  return render(<TransactionDetailView view={buildDetailView(detail)} />);
}

function section(title: string): HTMLElement {
  const found = screen.getByRole('heading', { name: title }).closest('section');
  if (found === null) throw new Error(`no section ${title}`);
  return found;
}

function valueIn(sectionTitle: string, label: string): string | null {
  return within(section(sectionTitle)).getByText(label).nextElementSibling?.textContent ?? null;
}

describe('TransactionDetailView wallet line', () => {
  it('shows a top-up as money added, with the sign, title, date and category', () => {
    show(wallet());
    expect(screen.getAllByText('+₹50')).toHaveLength(2); // the hero and the balance row
    expect(screen.getByText('Money Added')).toBeTruthy();
    expect(screen.getAllByText(formatLongDate(ISO, 'en-IN'))).toHaveLength(2); // the hero and the Date row
    expect(screen.getAllByText('Top-up').length).toBeGreaterThan(0);
  });

  it('shows the transaction info, balance and status sections with their values', () => {
    show(wallet());
    expect(valueIn('Transaction info', 'Transaction ID')).toBe('3F2B8C1E');
    expect(valueIn('Transaction info', 'Type')).toBe('Credit Topup');
    expect(valueIn('Transaction info', 'Description')).toBe('Wallet top-up');
    expect(valueIn('Date & time', 'Time')).toBe(formatTimeWithSeconds(ISO, 'en-IN'));
    expect(valueIn('Available Balance', 'Balance Before')).toBe('₹70');
    expect(valueIn('Available Balance', 'Add Money')).toBe('+₹50');
    expect(valueIn('Available Balance', 'Balance After Transaction')).toBe('₹120');
    expect(valueIn('Status', 'Wallet ID')).toBe('A1B2C3D4');
    expect(valueIn('Status', 'Processed By')).toBe('MLock Payment System');
  });

  it('shows a debit with a minus sign and the Amount label', () => {
    show(wallet({ type: 'debit_booking', amountPaise: 2050, balanceAfterPaise: 10000 }));
    expect(screen.getAllByText('-₹20.50').length).toBeGreaterThan(0);
    expect(valueIn('Available Balance', 'Balance Before')).toBe('₹120.50');
    expect(valueIn('Available Balance', 'Amount')).toBe('-₹20.50');
  });

  it('marks a completed line with a green tick and its explanation', () => {
    show(wallet());
    const status = within(section('Status')).getByText('Completed').closest('[data-state]');
    expect(status?.getAttribute('data-state')).toBe('ok');
    expect(within(section('Status')).getByText(/Transaction processed successfully/)).toBeTruthy();
  });
});

describe('TransactionDetailView payments', () => {
  it('shows a captured payment as received, in the booking colours', () => {
    show(payment());
    expect(screen.getByText('-₹30')).toBeTruthy();
    expect(screen.getByText('Booking Payment')).toBeTruthy();
    expect(valueIn('Payment info', 'Payment ID')).toBe('C4D5E6F7');
    expect(valueIn('Payment info', 'Method')).toBe('UPI');
    expect(valueIn('Payment info', 'Razorpay Ref')).toBe('pay_Abc123');
    const status = within(section('Status')).getByText('Captured').closest('[data-state]');
    expect(status?.getAttribute('data-state')).toBe('ok');
  });

  it('shows a failed payment with a red cross and no captured time', () => {
    show(payment({ status: 'failed', capturedAt: null }));
    const status = within(section('Status')).getByText('Failed').closest('[data-state]');
    expect(status?.getAttribute('data-state')).toBe('failed');
    expect(within(section('Status')).getByText(/Payment was not completed/)).toBeTruthy();
    expect(within(section('Date & time')).queryByText('Captured At')).toBeNull();
  });

  it('shows a paid outstanding charge with its reason and invoice', () => {
    show(charge());
    expect(screen.getByText('Outstanding Charge Paid')).toBeTruthy();
    expect(valueIn('Charge info', 'Charge for')).toBe('Overtime charge');
    expect(valueIn('Charge info', 'Booking')).toBe('INV-2026-0042');
    expect(valueIn('Charge info', 'Paid via')).toBe('Razorpay');
    expect(screen.queryByRole('heading', { name: 'Status' })).toBeNull();
  });
});

describe('TransactionDetailView languages and safety', () => {
  it('shows the same page in Hindi', async () => {
    await i18n.changeLanguage('hi');
    show(wallet());
    expect(screen.getByRole('heading', { name: 'लेनदेन की जानकारी' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'तारीख और समय' })).toBeTruthy();
  });

  it('never lets a raw dictionary key reach the screen', async () => {
    const all: TransactionDetail[] = [
      wallet(),
      wallet({ type: 'something_new', referenceId: 'abcdef12-3456-7890-abcd-ef1234567890', referenceType: 'door_open' }),
      payment(),
      payment({ status: 'weird', paymentMethod: null }),
      charge({ reason: 'weird', paymentMethod: 'wallet' }),
    ];
    for (const language of ['en', 'hi']) {
      await i18n.changeLanguage(language);
      for (const detail of all) {
        const { container, unmount } = show(detail);
        expect(container.textContent ?? '').not.toMatch(/\b(detail|wallet|dues|bookings)\.[a-zA-Z_.]+/);
        unmount();
      }
    }
  });
});
