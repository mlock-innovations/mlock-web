import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TransactionRow } from '@/components/wallet-screen/TransactionRow';
import { formatDateTime } from '@/lib/dates/format-date-time';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { chargeItem, razorpayItem, walletItem } from '../../lib/money-flow/history/fixtures';

const WHEN = '2026-11-02T14:11:00.000Z';

beforeEach(async () => {
  await i18n.changeLanguage('en');
});

afterEach(async () => {
  await i18n.changeLanguage('en');
});

describe('TransactionRow: a wallet line', () => {
  const credit = walletItem({
    type: 'credit_topup',
    amountPaise: 10000,
    balanceAfterPaise: 15000,
    description: 'Wallet top-up',
    createdAt: WHEN,
  });

  it('shows the title, the date, the description, the source and the balance after', () => {
    render(<TransactionRow item={credit} />);
    expect(screen.getByText('Money Added')).toBeTruthy();
    expect(screen.getByText(formatDateTime(WHEN))).toBeTruthy();
    expect(screen.getByText('Wallet top-up')).toBeTruthy();
    expect(screen.getByText('MLock Wallet')).toBeTruthy();
    expect(screen.getByText('Bal: ₹150')).toBeTruthy();
  });

  it('shows money in as a green plus', () => {
    render(<TransactionRow item={credit} />);
    expect(screen.getByText('+₹100').className).toContain('text-green-600');
  });

  it('shows money out as a red minus', () => {
    render(<TransactionRow item={walletItem({ type: 'debit_booking', amountPaise: 6000, createdAt: WHEN })} />);
    expect(screen.getByText('-₹60').className).toContain('text-red-600');
  });

  it('links to the detail page of that wallet line', () => {
    render(<TransactionRow item={walletItem({ id: 't1', createdAt: WHEN })} />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/wallet/t1?source=wallet');
  });

  it('keeps an id with special characters safe in the link', () => {
    render(<TransactionRow item={walletItem({ id: 'a/b?c', createdAt: WHEN })} />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/wallet/a%2Fb%3Fc?source=wallet');
  });

  it('shows a dash when the time cannot be read', () => {
    render(<TransactionRow item={walletItem({ createdAt: 'nope' })} />);
    expect(screen.getByText('—')).toBeTruthy();
  });
});

describe('TransactionRow: a booking paid by card or UPI', () => {
  const paid = razorpayItem({
    id: 'r1',
    bookingId: 'bk_12345678',
    amountPaise: 4500,
    paymentMethod: 'upi',
    status: 'captured',
    createdAt: WHEN,
  });

  it('shows the booking number, how it was paid and that it succeeded', () => {
    render(<TransactionRow item={paid} />);
    expect(screen.getByText('Booking Payment')).toBeTruthy();
    expect(screen.getByText('Booking #12345678')).toBeTruthy();
    expect(screen.getByText('UPI · Razorpay')).toBeTruthy();
    expect(screen.getByText('-₹45')).toBeTruthy();
    expect(screen.getByText('Success').className).toContain('text-slate-400');
  });

  it('shows a failed payment in red', () => {
    render(<TransactionRow item={razorpayItem({ status: 'failed', createdAt: WHEN })} />);
    expect(screen.getByText('Failed').className).toContain('text-red-600');
  });

  it('links to the detail page of that payment', () => {
    render(<TransactionRow item={paid} />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/wallet/r1?source=razorpay');
  });
});

describe('TransactionRow: an outstanding charge paid by card or UPI', () => {
  const charge = chargeItem({ id: 'c1', amountPaise: 2000, invoiceNumber: 'INV-9', reason: 'overtime_shortfall', createdAt: WHEN });

  it('shows the reason and the invoice number', () => {
    render(<TransactionRow item={charge} />);
    expect(screen.getByText('Outstanding Charge Paid')).toBeTruthy();
    expect(screen.getByText(`${en.dues.reason.overtime_shortfall} · INV-9`)).toBeTruthy();
    expect(screen.getByText('-₹20')).toBeTruthy();
    expect(screen.getByText('Success')).toBeTruthy();
  });

  it('links to the detail page of that charge payment', () => {
    render(<TransactionRow item={charge} />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/wallet/c1?source=charge');
  });
});

describe('TransactionRow: in Hindi', () => {
  it('writes the title, the balance line and the date in Hindi', async () => {
    await i18n.changeLanguage('hi');
    const item = walletItem({
      type: 'credit_topup',
      amountPaise: 10000,
      balanceAfterPaise: 15000,
      description: null,
      createdAt: WHEN,
    });
    render(<TransactionRow item={item} />);
    expect(screen.getByText('पैसे जुड़े')).toBeTruthy();
    expect(screen.getByText(formatDateTime(WHEN, 'hi-IN'))).toBeTruthy();
    const balance = screen.getByText(/₹150/, { selector: 'span' });
    expect(balance.textContent).not.toContain('Bal');
    expect(screen.queryByText('Money Added')).toBeNull();
  });
});
