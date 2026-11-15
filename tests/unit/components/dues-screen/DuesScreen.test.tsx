import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { DuesScreen } from '@/components/dues-screen/DuesScreen';
import { useDuesScreen } from '@/components/dues-screen/useDuesScreen';
import type { DuesScreenModel } from '@/components/dues-screen/useDuesScreen';
import type { Due } from '@/lib/money-flow/dues/types';

vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));
vi.mock('@/components/dues-screen/useDuesScreen', () => ({ useDuesScreen: vi.fn() }));

const router = { back: vi.fn(), push: vi.fn() };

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

function model(overrides: Partial<DuesScreenModel> = {}): DuesScreenModel {
  return {
    status: 'ready',
    retry: vi.fn(),
    pending: [],
    pendingTotalPaise: 0,
    historyRows: [],
    wallet: { balancePaise: 5000, isLocked: false, updatedAt: null },
    busy: null,
    confirming: false,
    payWithWallet: vi.fn(),
    payWithRazorpay: vi.fn(),
    locale: 'en-IN',
    ...overrides,
  };
}

function show(value: DuesScreenModel) {
  vi.mocked(useDuesScreen).mockReturnValue(value);
  render(<DuesScreen />);
}

beforeEach(() => {
  vi.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  router.back.mockClear();
  router.push.mockClear();
});

afterEach(cleanup);

describe('DuesScreen', () => {
  it('has a title and a back button', () => {
    show(model());
    expect(screen.getByRole('heading', { name: 'Outstanding Charges' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
  });

  it('shows a spinner while the charges load', () => {
    show(model({ status: 'loading' }));
    expect(screen.getByRole('status', { name: 'Loading...' })).toBeTruthy();
    expect(screen.queryByText("You're all clear")).toBeNull();
  });

  it('says it could not load, and retries when asked', () => {
    const retry = vi.fn();
    show(model({ status: 'error', retry }));
    expect(screen.getByText("Couldn't load this")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('says everything is clear, with no charge cards, when nothing is owed', () => {
    show(model());
    expect(screen.getByText("You're all clear")).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Pay / })).toBeNull();
  });

  it('shows the total owed and a card with pay buttons for each charge', () => {
    const payWithWallet = vi.fn();
    const payWithRazorpay = vi.fn();
    show(
      model({
        pending: [due(), due({ id: 'd2', reason: 'door_open_extra', totalDuePaise: 500, amountPaidPaise: 0, invoiceNumber: 'INV-2' })],
        pendingTotalPaise: 2500,
        payWithWallet,
        payWithRazorpay,
      }),
    );
    expect(screen.getByText('Total to pay')).toBeTruthy();
    expect(screen.getByText('₹25')).toBeTruthy();
    expect(screen.getByText('Overtime charge')).toBeTruthy();
    expect(screen.getByText('Door left open')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pay ₹20 from Wallet' }));
    expect(payWithWallet).toHaveBeenCalledWith('d1');
    fireEvent.click(screen.getByRole('button', { name: 'Pay ₹5 with Razorpay' }));
    expect(payWithRazorpay).toHaveBeenCalledWith('d2');
  });

  it('shows the previous charges below', () => {
    show(model({ historyRows: [{ kind: 'header', key: 'h1', label: 'Today' }, { kind: 'due', key: 'p1', due: due({ id: 'p1', status: 'cleared', amountPaidPaise: 3000 }) }] }));
    expect(screen.getByRole('button', { name: /Previous charges/ })).toBeTruthy();
  });

  it('goes back when the browser has somewhere to go back to', () => {
    Object.defineProperty(window.history, 'length', { value: 3, configurable: true });
    try {
      show(model());
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      expect(router.back).toHaveBeenCalledTimes(1);
      expect(router.push).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(window.history, 'length');
    }
  });

  it('goes to the Profile page when the page was opened directly', () => {
    Object.defineProperty(window.history, 'length', { value: 1, configurable: true });
    try {
      show(model());
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      expect(router.push).toHaveBeenCalledWith('/profile');
      expect(router.back).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(window.history, 'length');
    }
  });
});
