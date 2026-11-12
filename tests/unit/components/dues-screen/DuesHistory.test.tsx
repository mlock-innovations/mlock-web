import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@/lib/i18n';
import { DuesHistory } from '@/components/dues-screen/DuesHistory';
import type { DuesHistoryRow } from '@/lib/money-flow/dues/history-rows';
import type { Due, WalletCharge } from '@/lib/money-flow/dues/types';

afterEach(cleanup);

function due(overrides: Partial<Due> = {}): Due {
  return {
    id: 'd1',
    bookingId: 'b1',
    invoiceNumber: 'INV-1',
    totalDuePaise: 3000,
    amountPaidPaise: 3000,
    reason: 'overtime_shortfall',
    status: 'cleared',
    createdAt: '2026-11-02T10:00:00Z',
    clearedAt: '2026-11-02T11:00:00Z',
    payments: [{ id: 'p1', amountPaise: 3000, paymentMethod: 'razorpay', razorpayPaymentId: 'pay_1', createdAt: '2026-11-02T10:30:00Z' }],
    ...overrides,
  };
}

function walletCharge(overrides: Partial<WalletCharge> = {}): WalletCharge {
  return {
    id: 'w1',
    bookingId: 'b2',
    invoiceNumber: 'INV-2',
    amountPaise: 500,
    referenceType: 'door_open',
    createdAt: '2026-11-02T09:00:00Z',
    ...overrides,
  };
}

const header = (label: string): DuesHistoryRow => ({ kind: 'header', key: `h-${label}`, label });
const dueRow = (value: Due): DuesHistoryRow => ({ kind: 'due', key: value.id, due: value });
const walletRow = (value: WalletCharge): DuesHistoryRow => ({ kind: 'wallet', key: `w-${value.id}`, charge: value });

function renderHistory(rows: DuesHistoryRow[]) {
  return render(<DuesHistory rows={rows} locale="en-IN" />);
}

describe('DuesHistory', () => {
  it('shows nothing when there are no past charges', () => {
    const { container } = renderHistory([]);
    expect(container.textContent).toBe('');
  });

  it('shows the title with how many charges there are, not counting day headings', () => {
    renderHistory([header('Today'), dueRow(due()), walletRow(walletCharge())]);
    const toggle = screen.getByRole('button', { name: /Previous charges/ });
    expect(toggle.textContent).toContain('Previous charges');
    expect(toggle.textContent).toContain('2');
    expect(screen.getByText('Today')).toBeTruthy();
  });

  it('shows a cleared charge as Paid and a waived one as Waived, each with its total', () => {
    renderHistory([dueRow(due({ id: 'a' })), dueRow(due({ id: 'b', status: 'waived', clearedAt: null, amountPaidPaise: 1000, reason: 'door_open_extra' }))]);
    expect(screen.getByText('Overtime charge')).toBeTruthy();
    expect(screen.getByText('Door left open')).toBeTruthy();
    expect(screen.getAllByText('₹30')).toHaveLength(2);
    expect(screen.getByText('Paid')).toBeTruthy();
    expect(screen.getByText('Waived')).toBeTruthy();
  });

  it('shows a wallet-paid charge as Paid, naming the wallet, and falls back to "Booking" without an invoice', () => {
    renderHistory([walletRow(walletCharge({ invoiceNumber: null }))]);
    expect(screen.getByText('Door left open')).toBeTruthy();
    expect(screen.getByText('₹5')).toBeTruthy();
    expect(screen.getByText('Paid')).toBeTruthy();
    expect(screen.getByText(/^Booking · .*· Wallet$/)).toBeTruthy();
  });

  it('shows a general label for a wallet-paid charge of a type it does not know', () => {
    renderHistory([walletRow(walletCharge({ referenceType: 'other' }))]);
    expect(screen.getByText('Outstanding charge')).toBeTruthy();
  });

  it('opens a paid charge to show when it was paid in full and each payment, and closes it again', () => {
    renderHistory([dueRow(due())]);
    const row = screen.getByRole('button', { name: /Overtime charge/ });
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(/Paid in full on/)).toBeNull();

    fireEvent.click(row);
    expect(row.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/^Paid in full on /)).toBeTruthy();
    expect(screen.getByText(/^₹30 via Razorpay · /)).toBeTruthy();

    fireEvent.click(row);
    expect(screen.queryByText(/Paid in full on/)).toBeNull();
  });

  it('says "Paid in full" without a date when the date is not known', () => {
    renderHistory([dueRow(due({ clearedAt: null }))]);
    fireEvent.click(screen.getByRole('button', { name: /Overtime charge/ }));
    expect(screen.getByText('Paid in full')).toBeTruthy();
  });

  it('opens a waived charge to show how much MLock support cancelled', () => {
    renderHistory([dueRow(due({ status: 'waived', clearedAt: null, amountPaidPaise: 1000, payments: [] }))]);
    fireEvent.click(screen.getByRole('button', { name: /Overtime charge/ }));
    expect(screen.getByText('₹20 cancelled by MLock support')).toBeTruthy();
  });

  it('names the wallet as the way a wallet payment was made', () => {
    renderHistory([dueRow(due({ payments: [{ id: 'p2', amountPaise: 1000, paymentMethod: 'wallet', razorpayPaymentId: null, createdAt: '2026-11-02T10:30:00Z' }] }))]);
    fireEvent.click(screen.getByRole('button', { name: /Overtime charge/ }));
    expect(screen.getByText(/^₹10 via Wallet · /)).toBeTruthy();
  });

  it('does not let a wallet-paid charge be opened, because it has no more to show', () => {
    renderHistory([walletRow(walletCharge())]);
    expect(screen.queryByRole('button', { name: /Door left open/ })).toBeNull();
  });

  it('hides the list when the title is pressed, and shows it again when pressed again', () => {
    renderHistory([header('Today'), dueRow(due())]);
    const toggle = screen.getByRole('button', { name: /Previous charges/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Overtime charge')).toBeNull();
    expect(screen.queryByText('Today')).toBeNull();

    fireEvent.click(toggle);
    expect(screen.getByText('Overtime charge')).toBeTruthy();
  });
});
