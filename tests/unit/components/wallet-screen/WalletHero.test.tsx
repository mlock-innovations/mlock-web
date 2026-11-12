import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WalletHero } from '@/components/wallet-screen/WalletHero';
import type { WalletHeroBalance, WalletHeroDues } from '@/components/wallet-screen/WalletHero';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { formatPaise } from '@/lib/money-flow/format-paise';

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

const READY: WalletHeroBalance = { status: 'ready', paise: 15_000, locked: false };
const NO_DUES: WalletHeroDues = { due: false, pendingTotalPaise: 0 };

function renderHero(over: { balance?: WalletHeroBalance; dues?: WalletHeroDues } = {}) {
  const onRetry = vi.fn();
  const onAddMoney = vi.fn();
  render(<WalletHero balance={over.balance ?? READY} dues={over.dues ?? NO_DUES} onRetry={onRetry} onAddMoney={onAddMoney} />);
  return { onRetry, onAddMoney };
}

describe('WalletHero: the balance', () => {
  it('shows the balance with its label, and Add Money opens the top-up', () => {
    const { onAddMoney } = renderHero();
    expect(screen.getByText('Available Balance')).toBeTruthy();
    expect(screen.getByText(formatPaise(15_000))).toBeTruthy();
    const add = screen.getByRole('button', { name: 'Add Money' });
    expect(add.hasAttribute('disabled')).toBe(false);
    fireEvent.click(add);
    expect(onAddMoney).toHaveBeenCalledTimes(1);
  });

  it('shows a loading indicator, no amount, and a disabled Add Money while the balance loads', () => {
    const { onAddMoney } = renderHero({ balance: { status: 'loading' } });
    expect(screen.getByRole('status', { name: 'Loading balance' })).toBeTruthy();
    expect(screen.queryByText('Available Balance')).toBeNull();
    const add = screen.getByRole('button', { name: 'Add Money' });
    expect(add.hasAttribute('disabled')).toBe(true);
    fireEvent.click(add);
    expect(onAddMoney).not.toHaveBeenCalled();
  });

  it('says the balance is unavailable, never shows Rs. 0, and offers Retry', () => {
    const { onRetry, onAddMoney } = renderHero({ balance: { status: 'unavailable' } });
    expect(screen.getByText('Balance unavailable')).toBeTruthy();
    expect(screen.queryByText('Available Balance')).toBeNull();
    expect(screen.queryByText(formatPaise(0))).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    const add = screen.getByRole('button', { name: 'Add Money' });
    expect(add.hasAttribute('disabled')).toBe(true);
    fireEvent.click(add);
    expect(onAddMoney).not.toHaveBeenCalled();
  });

  it('shows a Wallet Locked badge only when the wallet is locked', () => {
    renderHero({ balance: { status: 'ready', paise: 15_000, locked: true } });
    expect(screen.getByText(en.wallet.walletLocked)).toBeTruthy();
    cleanup();
    renderHero();
    expect(screen.queryByText(en.wallet.walletLocked)).toBeNull();
  });
});

describe('WalletHero: outstanding charges', () => {
  it('shows a banner with the amount that links to the charges page', () => {
    renderHero({ dues: { due: true, pendingTotalPaise: 25_000 } });
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/outstanding-charges');
    expect(link.textContent).toContain(`${formatPaise(25_000)} outstanding`);
    expect(link.textContent).toContain('Pay to book a new locker');
  });

  it('shows a general banner when charges are due but no amount is known', () => {
    renderHero({ dues: { due: true, pendingTotalPaise: 0 } });
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/outstanding-charges');
    expect(link.textContent).toContain('You have outstanding charges — tap to view');
    expect(link.textContent).not.toContain('Pay to book a new locker');
  });

  it('shows only a quiet Outstanding charges link when nothing is due', () => {
    renderHero();
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/outstanding-charges');
    expect(link.textContent).toBe('Outstanding charges');
  });
});

describe('WalletHero: Hindi', () => {
  it('shows every word in Hindi', async () => {
    await i18n.changeLanguage('hi');
    renderHero({ dues: { due: true, pendingTotalPaise: 25_000 } });
    expect(screen.getByText(hi.wallet.availableBalance)).toBeTruthy();
    expect(screen.getByRole('button', { name: hi.wallet.addMoney })).toBeTruthy();
    expect(screen.getByRole('link').textContent).toContain(`${formatPaise(25_000)} बकाया`);
    cleanup();
    renderHero({ balance: { status: 'unavailable' } });
    expect(screen.getByText('बैलेंस उपलब्ध नहीं है')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'फिर कोशिश करें' })).toBeTruthy();
  });
});
