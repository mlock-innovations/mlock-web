import '@/lib/i18n';
import { fireEvent, render, screen } from '@testing-library/react';
import i18n from 'i18next';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { OvertimeSheet } from '@/components/booking-screen/OvertimeSheet';

type Props = ComponentProps<typeof OvertimeSheet>;

function show(overrides: Partial<Props> = {}) {
  const props: Props = {
    open: true,
    amountPaise: 4500,
    processing: null,
    onClose: vi.fn(),
    onPayWallet: vi.fn(),
    onPayCard: vi.fn(),
    ...overrides,
  };
  render(<OvertimeSheet {...props} />);
  return props;
}

const walletName = (): string => i18n.t('wallet.title');
const cardName = (): string => i18n.t('payment.payNow');

describe('OvertimeSheet: what it shows', () => {
  it('shows nothing while closed', () => {
    show({ open: false });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is a dialog named Pay Overtime', () => {
    show();
    expect(screen.getByRole('dialog', { name: 'Pay Overtime' })).toBeTruthy();
  });

  it('shows the amount owed, keeping the paise', () => {
    show({ amountPaise: 4550 });
    expect(screen.getByText('₹45.50')).toBeTruthy();
  });

  it('shows whole rupees without paise', () => {
    show({ amountPaise: 4500 });
    expect(screen.getByText('₹45')).toBeTruthy();
  });

  it('explains that the amount is for time beyond the booking and keeps growing', () => {
    show();
    expect(screen.getByText('Charged for time used beyond your booking')).toBeTruthy();
    expect(screen.getByText('The amount goes up every minute until you pay.')).toBeTruthy();
  });

  it('writes both notes in the same light red as the phone app, the second one in semi-bold', () => {
    show();
    const first = screen.getByText('Charged for time used beyond your booking');
    const second = screen.getByText('The amount goes up every minute until you pay.');
    expect(first.classList.contains('text-red-500')).toBe(true);
    expect(second.classList.contains('text-red-500')).toBe(true);
    expect(second.classList.contains('font-semibold')).toBe(true);
  });

  it('puts the amount in a red card', () => {
    show();
    const card = screen.getByText('₹45').parentElement;
    expect(card).not.toBeNull();
    expect(card?.classList.contains('bg-red-50')).toBe(true);
    expect(card?.classList.contains('border-red-200')).toBe(true);
  });

  it('offers the wallet in green and the card in dark, as the phone app does', () => {
    show();
    expect(screen.getByRole('button', { name: walletName() }).classList.contains('bg-green-600')).toBe(true);
    expect(screen.getByRole('button', { name: cardName() }).classList.contains('bg-slate-900')).toBe(true);
  });
});

describe('OvertimeSheet: paying', () => {
  it('pays from the wallet when the wallet button is pressed', () => {
    const props = show();
    fireEvent.click(screen.getByRole('button', { name: walletName() }));
    expect(props.onPayWallet).toHaveBeenCalledTimes(1);
    expect(props.onPayCard).toHaveBeenCalledTimes(0);
  });

  it('pays by card or UPI when the card button is pressed', () => {
    const props = show();
    fireEvent.click(screen.getByRole('button', { name: cardName() }));
    expect(props.onPayCard).toHaveBeenCalledTimes(1);
    expect(props.onPayWallet).toHaveBeenCalledTimes(0);
  });

  it.each([['wallet'], ['card']] as const)('while paying (%s) both buttons are locked, so nothing is paid twice', (processing) => {
    const props = show({ processing });
    const buttons = screen.getAllByRole('button') as HTMLButtonElement[];
    expect(buttons.length).toBe(2);
    for (const button of buttons) {
      expect(button.disabled).toBe(true);
      expect(button.getAttribute('aria-busy')).toBe('true');
      fireEvent.click(button);
    }
    expect(props.onPayWallet).toHaveBeenCalledTimes(0);
    expect(props.onPayCard).toHaveBeenCalledTimes(0);
  });
});

describe('OvertimeSheet: closing', () => {
  it('closes with the Escape key', () => {
    const props = show();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the dark area outside is pressed', () => {
    const props = show();
    const backdrop = screen.getByRole('dialog').parentElement;
    expect(backdrop).not.toBeNull();
    if (backdrop !== null) fireEvent.click(backdrop);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('does not close when the sheet itself is pressed', () => {
    const props = show();
    fireEvent.click(screen.getByRole('dialog'));
    expect(props.onClose).toHaveBeenCalledTimes(0);
  });

  it('cannot be closed by Escape or by pressing outside while a payment is in progress', () => {
    const props = show({ processing: 'card' });
    fireEvent.keyDown(window, { key: 'Escape' });
    const backdrop = screen.getByRole('dialog').parentElement;
    if (backdrop !== null) fireEvent.click(backdrop);
    expect(props.onClose).toHaveBeenCalledTimes(0);
  });
});

describe('OvertimeSheet in Hindi', () => {
  it('is named in Hindi', async () => {
    await i18n.changeLanguage('hi');
    try {
      const title = i18n.t('bookings.overtimePayment');
      expect(title).not.toBe('Pay Overtime');
      show();
      expect(screen.getByRole('dialog', { name: title })).toBeTruthy();
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});
