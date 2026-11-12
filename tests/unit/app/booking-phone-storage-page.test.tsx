import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import PhoneStoragePage from '@/app/(app)/booking/phone-storage/page';
import { durationHref, pinSetupHref } from '@/lib/booking-flow/routes';
import type { LockerSelection } from '@/lib/booking-flow/selection';
import { formatPaise } from '@/lib/money-flow/format-paise';
import { usePinStatus } from '@/lib/money-flow/phone-storage/use-pin-status';
import { useWalletBalance } from '@/lib/money-flow/wallet/use-wallet-balance';

const { router, search } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), back: vi.fn() },
  search: { value: '' },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(search.value),
}));
vi.mock('@/lib/money-flow/wallet/use-wallet-balance', () => ({ useWalletBalance: vi.fn() }));
vi.mock('@/lib/money-flow/phone-storage/use-pin-status', () => ({ usePinStatus: vi.fn() }));

const T = en.phoneStorage;
const SELECTION: LockerSelection = { stationId: 's1', lockerId: 'l1', lockerNumber: 'A1', lockerSize: 'small', lockerName: '' };
const LINK = pinSetupHref('create', SELECTION).replace('/booking/pin-setup', '/booking/phone-storage').replace('&mode=create', '');

const refetchWallet = vi.fn();
const refetchPin = vi.fn();

interface Answer<T> {
  data?: T;
  isFetching?: boolean;
  isError?: boolean;
}

function open(wallet: Answer<{ balancePaise: number }>, pin: Answer<{ hasPin: boolean; isTemporary: boolean }>, href: string = LINK) {
  search.value = href.split('?')[1] ?? '';
  vi.mocked(useWalletBalance).mockReturnValue({
    data: wallet.data,
    isFetching: wallet.isFetching ?? false,
    isError: wallet.isError ?? false,
    refetch: refetchWallet,
  } as unknown as ReturnType<typeof useWalletBalance>);
  vi.mocked(usePinStatus).mockReturnValue({
    data: pin.data,
    isFetching: pin.isFetching ?? false,
    isError: pin.isError ?? false,
    refetch: refetchPin,
  } as unknown as ReturnType<typeof usePinStatus>);
  render(<PhoneStoragePage />);
}

const ENOUGH = { data: { balancePaise: 25000 } };
const SHORT = { data: { balancePaise: 4000 } };
const REAL_PIN = { data: { hasPin: true, isTemporary: false } };

function yesButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: T.yes }) as HTMLButtonElement;
}

beforeEach(() => {
  router.push.mockReset();
  router.replace.mockReset();
  router.back.mockReset();
  refetchWallet.mockReset();
  refetchPin.mockReset();
});

afterEach(() => {
  cleanup();
});

describe('booking phone storage page', () => {
  it('shows the question and the chosen locker', () => {
    open(ENOUGH, REAL_PIN);
    expect(screen.getByText(T.heroTitle)).toBeTruthy();
    expect(screen.getByText('Small · A1')).toBeTruthy();
  });

  it('with enough money and a real PIN, "Yes" goes straight to the duration with a phone', () => {
    open(ENOUGH, REAL_PIN);
    expect(yesButton().disabled).toBe(false);
    fireEvent.click(yesButton());
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith(durationHref(SELECTION, true));
  });

  it('with no PIN yet, "Yes" goes to create one first', () => {
    open(ENOUGH, { data: { hasPin: false, isTemporary: false } });
    fireEvent.click(yesButton());
    expect(router.push).toHaveBeenCalledWith(pinSetupHref('create', SELECTION));
  });

  it('with a temporary PIN, "Yes" goes to change it first', () => {
    open(ENOUGH, { data: { hasPin: true, isTemporary: true } });
    fireEvent.click(yesButton());
    expect(router.push).toHaveBeenCalledWith(pinSetupHref('change', SELECTION));
  });

  it('"No" goes to the duration without a phone, even when the wallet and PIN checks have failed', () => {
    open({ isError: true }, { isError: true });
    fireEvent.click(screen.getByRole('button', { name: T.no }));
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith(durationHref(SELECTION, false));
  });

  it('when the wallet is short, says by how much, keeps "Yes" off and offers "Add money"', () => {
    open(SHORT, REAL_PIN);
    expect(screen.getByText(T.walletLine.replace('{{amount}}', formatPaise(4000)))).toBeTruthy();
    expect(screen.getByText(T.walletShort.replace('{{amount}}', formatPaise(6000)))).toBeTruthy();
    expect(yesButton().disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: T.addMoney }));
    expect(router.push).toHaveBeenCalledWith('/wallet');
  });

  it('when the wallet is enough, says it meets the minimum and offers no "Add money"', () => {
    open(ENOUGH, REAL_PIN);
    expect(screen.getByText(T.walletOk)).toBeTruthy();
    expect(screen.queryByRole('button', { name: T.addMoney })).toBeNull();
  });

  it('when the balance could not be read, says so (never "short"), keeps "Yes" off and retries on request', () => {
    open({ isError: true }, REAL_PIN);
    expect(screen.getByText(T.balanceUnavailable)).toBeTruthy();
    expect(screen.queryByText(/Short by/)).toBeNull();
    expect(yesButton().disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: en.common.retry }));
    expect(refetchWallet).toHaveBeenCalledTimes(1);
  });

  it('while the balance is being fetched again, shows the spinner and does not trust the old balance', () => {
    open({ ...ENOUGH, isFetching: true }, REAL_PIN);
    expect(screen.getByRole('status', { name: T.checkingWallet })).toBeTruthy();
    expect(yesButton().disabled).toBe(true);
  });

  it('when the PIN status could not be checked, keeps "Yes" off, says so and retries on request', () => {
    open(ENOUGH, { isError: true });
    expect(screen.getByText(T.pinUnavailable)).toBeTruthy();
    expect(yesButton().disabled).toBe(true);
    fireEvent.click(yesButton());
    expect(router.push).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: en.common.retry }));
    expect(refetchPin).toHaveBeenCalledTimes(1);
  });

  it('while the PIN status is being fetched, keeps "Yes" off without showing a problem', () => {
    open(ENOUGH, { ...REAL_PIN, isFetching: true });
    expect(yesButton().disabled).toBe(true);
    expect(screen.queryByText(T.pinUnavailable)).toBeNull();
  });

  it('says so, and offers no choices, when the locker is missing from the link', () => {
    open(ENOUGH, REAL_PIN, '/booking/phone-storage?stationId=s1');
    expect(screen.getByText(T.invalidLink)).toBeTruthy();
    expect(screen.queryByRole('button', { name: T.yes })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: en.common.back }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});
