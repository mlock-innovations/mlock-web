import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { DueCard } from '@/components/dues-screen/DueCard';
import type { Due } from '@/lib/money-flow/dues/types';
import type { PayBusy } from '@/lib/money-flow/dues/use-pay-due';
import type { WalletBalance } from '@/lib/money-flow/wallet/types';

afterEach(cleanup);

function due(overrides: Partial<Due> = {}): Due {
  return {
    id: 'd1',
    bookingId: 'b1',
    invoiceNumber: 'INV-1',
    totalDuePaise: 3000,
    amountPaidPaise: 1000,
    reason: 'overtime_shortfall',
    status: 'pending',
    createdAt: '2026-11-02T10:00:00Z',
    clearedAt: null,
    payments: [],
    ...overrides,
  };
}

const wallet = (overrides: Partial<WalletBalance> = {}): WalletBalance => ({ balancePaise: 5000, isLocked: false, updatedAt: null, ...overrides });

function renderCard(props: { wallet?: WalletBalance | null; busy?: PayBusy | null; confirming?: boolean; due?: Due } = {}) {
  const onPayWallet = vi.fn();
  const onPayRazorpay = vi.fn();
  render(
    <DueCard
      due={props.due ?? due()}
      wallet={props.wallet === undefined ? wallet() : props.wallet}
      busy={props.busy ?? null}
      confirming={props.confirming ?? false}
      locale="en-IN"
      onPayWallet={onPayWallet}
      onPayRazorpay={onPayRazorpay}
    />,
  );
  return { onPayWallet, onPayRazorpay };
}

const walletButton = () => screen.getByRole('button', { name: 'Pay ₹20 from Wallet' }) as HTMLButtonElement;
const razorpayButton = () => screen.getByRole('button', { name: 'Pay ₹20 with Razorpay' }) as HTMLButtonElement;

describe('DueCard', () => {
  it('shows what the charge is for, its invoice, and the total, paid and remaining amounts', () => {
    renderCard();
    expect(screen.getByText('Overtime charge')).toBeTruthy();
    expect(screen.getByText(/INV-1/)).toBeTruthy();
    expect(screen.getByText('Total').nextElementSibling?.textContent).toBe('₹30');
    expect(screen.getByText('Paid').nextElementSibling?.textContent).toBe('₹10');
    expect(screen.getByText('Remaining').nextElementSibling?.textContent).toBe('₹20');
  });

  it('shows the general label for a reason it does not know, never the raw code', () => {
    renderCard({ due: due({ reason: 'brand_new_code' }) });
    expect(screen.getByText('Outstanding charge')).toBeTruthy();
    expect(screen.queryByText('brand_new_code')).toBeNull();
  });

  it('pays the remaining amount from the wallet when the wallet covers it', () => {
    const { onPayWallet, onPayRazorpay } = renderCard();
    expect(walletButton().disabled).toBe(false);
    fireEvent.click(walletButton());
    expect(onPayWallet).toHaveBeenCalledWith('d1');
    expect(onPayRazorpay).not.toHaveBeenCalled();
  });

  it('pays the remaining amount with Razorpay', () => {
    const { onPayRazorpay } = renderCard();
    fireEvent.click(razorpayButton());
    expect(onPayRazorpay).toHaveBeenCalledWith('d1');
  });

  it('disables the wallet button and says why when the wallet is short, but leaves Razorpay available', () => {
    const { onPayWallet } = renderCard({ wallet: wallet({ balancePaise: 1500 }) });
    expect(walletButton().disabled).toBe(true);
    expect(screen.getByText('Wallet balance is ₹15, which is not enough. Add money to your wallet or pay with Razorpay.')).toBeTruthy();
    expect(razorpayButton().disabled).toBe(false);
    fireEvent.click(walletButton());
    expect(onPayWallet).not.toHaveBeenCalled();
  });

  it('disables the wallet button and says so when the wallet is locked', () => {
    renderCard({ wallet: wallet({ isLocked: true }) });
    expect(walletButton().disabled).toBe(true);
    expect(screen.getByText('Your wallet is locked. Pay with Razorpay instead.')).toBeTruthy();
    expect(razorpayButton().disabled).toBe(false);
  });

  it('disables the wallet button without blaming the balance while the wallet has not loaded', () => {
    renderCard({ wallet: null });
    expect(walletButton().disabled).toBe(true);
    expect(screen.queryByText(/not enough/)).toBeNull();
    expect(screen.queryByText(/locked/)).toBeNull();
  });

  it('disables both buttons while a payment for another charge is running', () => {
    renderCard({ busy: { dueId: 'other', method: 'wallet' } });
    expect(walletButton().disabled).toBe(true);
    expect(razorpayButton().disabled).toBe(true);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows a spinner on the button being used and disables both while paying this charge', () => {
    renderCard({ busy: { dueId: 'd1', method: 'razorpay' } });
    expect(walletButton().disabled).toBe(true);
    expect(razorpayButton().disabled).toBe(true);
    expect(razorpayButton().querySelector('[role="status"]')).not.toBeNull();
    expect(walletButton().querySelector('[role="status"]')).toBeNull();
  });

  it('says it is confirming the payment while the server clears the charge', () => {
    renderCard({ busy: { dueId: 'd1', method: 'razorpay' }, confirming: true });
    expect(screen.getByText('Confirming your payment. This can take a few seconds…')).toBeTruthy();
  });

  it('does not say it is confirming for a charge that is not being paid', () => {
    renderCard({ busy: { dueId: 'other', method: 'razorpay' }, confirming: true });
    expect(screen.queryByText(/Confirming your payment/)).toBeNull();
  });
});
