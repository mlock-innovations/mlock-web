import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { useWalletScreen } from '@/components/wallet-screen/useWalletScreen';
import en from '@/lib/i18n/locales/en.json';
import type { Due, DueStatus, DuesHistory } from '@/lib/money-flow/dues/types';
import type { HistoryItem } from '@/lib/money-flow/history/types';
import type { PaymentDialogSpec } from '@/lib/money-flow/payment-dialog-spec';
import type { TopupVerify, UseTopupDeps } from '@/lib/money-flow/wallet/use-topup';
import type { WalletBalance } from '@/lib/money-flow/wallet/types';

const state = vi.hoisted(() => {
  process.env['NEXT_PUBLIC_RAZORPAY_KEY_ID'] = 'rzp_test_key';
  return {
    token: 'tok' as string | null,
    api: { get: vi.fn(), post: vi.fn() },
    show: vi.fn(),
    checkout: vi.fn(),
    prepareCheckout: vi.fn(),
    history: {} as Record<string, unknown>,
    wallet: {} as Record<string, unknown>,
    balanceOptions: undefined as unknown,
    dues: {} as Record<string, unknown>,
    prefill: undefined as Record<string, string> | undefined,
    topup: {} as Record<string, unknown>,
    topupDeps: undefined as unknown,
  };
});

vi.mock('@/lib/useAuth', () => ({ useAuth: () => ({ token: state.token, ready: true }) }));
vi.mock('@/lib/api', () => ({ api: state.api }));
vi.mock('@/components/dialogs/AppDialog', () => ({ useAppDialog: () => ({ show: state.show }) }));
vi.mock('@/lib/money-flow/history/use-unified-history', () => ({ useUnifiedHistory: () => state.history }));
vi.mock('@/lib/money-flow/wallet/use-wallet-balance', () => ({
  WALLET_BALANCE_REFRESH_MS: 30_000,
  useWalletBalance: (options: unknown) => {
    state.balanceOptions = options;
    return state.wallet;
  },
}));
vi.mock('@/lib/money-flow/dues/use-dues-history', () => ({ useDuesHistory: () => state.dues }));
vi.mock('@/lib/profile/use-checkout-prefill', () => ({ useCheckoutPrefill: () => state.prefill }));
vi.mock('@/lib/money-flow/wallet/use-topup', () => ({
  useTopup: (deps: unknown) => {
    state.topupDeps = deps;
    return state.topup;
  },
}));
vi.mock('@/lib/payments/razorpay-checkout', () => ({
  createCheckout: () => state.checkout,
  prepareCheckout: state.prepareCheckout,
}));
vi.mock('@/lib/dates/use-day-text', async () => {
  const { ENGLISH_DAY_TEXT } = await import('@/lib/dates/day-label');
  return { useDayText: () => ENGLISH_DAY_TEXT };
});

const BALANCE: WalletBalance = { balancePaise: 15_000, isLocked: false, updatedAt: null };

function walletItem(id: string, type: string, sortTime: number): HistoryItem {
  return {
    source: 'wallet',
    sortTime,
    data: {
      id,
      type,
      amountPaise: 5_000,
      balanceAfterPaise: 5_000,
      description: null,
      referenceType: null,
      createdAt: new Date(sortTime).toISOString(),
    },
  };
}

function due(id: string, status: DueStatus): Due {
  return {
    id,
    bookingId: 'b1',
    invoiceNumber: `INV-${id}`,
    totalDuePaise: 3_000,
    amountPaidPaise: 0,
    reason: 'overtime_shortfall',
    status,
    createdAt: '2026-11-01T10:00:00Z',
    clearedAt: null,
    payments: [],
  };
}

function topupModel(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    presetRupees: null,
    inputText: '',
    setPreset: vi.fn(),
    setCustomText: vi.fn(),
    check: { ok: false, reason: 'enter-amount' },
    submit: vi.fn(),
    isRunning: false,
    checkoutOpen: false,
    verify: null as TopupVerify,
    dismissVerify: vi.fn(),
    ...over,
  };
}

interface Setup {
  history?: Record<string, unknown>;
  wallet?: Record<string, unknown>;
  dues?: Record<string, unknown>;
  topup?: Record<string, unknown>;
}

function setup(over: Setup = {}) {
  const loadMore = vi.fn();
  const retry = vi.fn();
  const refetchBalance = vi.fn();
  state.history = {
    status: 'ready',
    items: [],
    hasNextPage: false,
    isFetchingNextPage: false,
    loadMoreFailed: false,
    loadMore,
    retry,
    ...over.history,
  };
  state.wallet = { data: BALANCE, isError: false, refetch: refetchBalance, ...over.wallet };
  state.dues = { data: undefined, ...over.dues };
  state.topup = topupModel(over.topup);
  const hook = renderHook(() => useWalletScreen());
  return { ...hook, loadMore, retry, refetchBalance };
}

beforeEach(() => {
  state.token = 'tok';
  state.prefill = undefined;
  state.balanceOptions = undefined;
  state.topupDeps = undefined;
  state.show.mockReset();
  state.prepareCheckout.mockReset();
  state.prepareCheckout.mockResolvedValue(true);
});

describe('useWalletScreen: the balance', () => {
  it('shows the balance once it has been read', () => {
    const { result } = setup();
    expect(result.current.hero.balance).toEqual({ status: 'ready', paise: 15_000, locked: false });
  });

  it('is loading until the balance arrives', () => {
    const { result } = setup({ wallet: { data: undefined } });
    expect(result.current.hero.balance).toEqual({ status: 'loading' });
  });

  it('is unavailable, not zero, when the balance could not be read', () => {
    const { result } = setup({ wallet: { data: undefined, isError: true } });
    expect(result.current.hero.balance).toEqual({ status: 'unavailable' });
  });

  it('asks for the balance to be refreshed every 30 seconds while the page is open', () => {
    setup();
    expect(state.balanceOptions).toEqual({ refreshMs: 30_000 });
  });

  it('reads the balance again when Retry is pressed', () => {
    const { result, refetchBalance } = setup({ wallet: { data: undefined, isError: true } });
    act(() => result.current.hero.onRetry());
    expect(refetchBalance).toHaveBeenCalledTimes(1);
  });
});

describe('useWalletScreen: outstanding charges', () => {
  it('shows nothing owed until the charges have loaded', () => {
    const { result } = setup();
    expect(result.current.hero.dues).toEqual({ due: false, pendingTotalPaise: 0 });
  });

  it('shows what is owed while a charge is pending', () => {
    const data: DuesHistory = { dues: [due('1', 'pending')], pendingTotalPaise: 3_000, walletCharges: [] };
    const { result } = setup({ dues: { data } });
    expect(result.current.hero.dues).toEqual({ due: true, pendingTotalPaise: 3_000 });
  });
});

describe('useWalletScreen: the top-up sheet', () => {
  it('is closed at first and opens from Add Money', () => {
    const { result } = setup();
    expect(result.current.topup.open).toBe(false);
    act(() => result.current.hero.onAddMoney());
    expect(result.current.topup.open).toBe(true);
  });

  it.each([
    ['still loading', { data: undefined }],
    ['unavailable', { data: undefined, isError: true }],
  ])('does not open while the balance is %s', (_name, wallet) => {
    const { result } = setup({ wallet });
    act(() => result.current.hero.onAddMoney());
    expect(result.current.topup.open).toBe(false);
  });

  it('closes when asked to', () => {
    const { result } = setup();
    act(() => result.current.hero.onAddMoney());
    act(() => result.current.topup.onClose());
    expect(result.current.topup.open).toBe(false);
  });

  it('gives the sheet the balance it may add to', () => {
    const { result } = setup();
    expect(result.current.topup.balancePaise).toBe(15_000);
    expect(result.current.topup.balanceKnown).toBe(true);
  });

  it('says the balance is not known, with 0 as a placeholder, when it could not be read', () => {
    const { result } = setup({ wallet: { data: undefined, isError: true } });
    expect(result.current.topup.balancePaise).toBe(0);
    expect(result.current.topup.balanceKnown).toBe(false);
  });

  it('gives the sheet the top-up, with what it needs to draw', () => {
    const { result } = setup({ topup: { inputText: '200', presetRupees: 200 } });
    expect(result.current.topup.model).toMatchObject({
      inputText: '200',
      presetRupees: 200,
      isRunning: false,
      checkoutOpen: false,
    });
  });

  it('tells the sheet when the payment window is open, so it can step out of the way', () => {
    const { result } = setup({ topup: { checkoutOpen: true } });
    expect(result.current.topup.model.checkoutOpen).toBe(true);
  });

  it('warms up the payment window when the sheet opens, and not before', () => {
    const { result } = setup();
    expect(state.prepareCheckout).not.toHaveBeenCalled();
    act(() => result.current.hero.onAddMoney());
    expect(state.prepareCheckout).toHaveBeenCalledTimes(1);
  });
});

describe('useWalletScreen: paying', () => {
  it('starts the top-up with the login, the shared payment window, the prefill and the balance', () => {
    state.prefill = { name: 'Asha Rao', contact: '+919876543210' };
    setup();
    const deps = state.topupDeps as UseTopupDeps;
    expect(deps.api).toBe(state.api);
    expect(deps.token).toBe('tok');
    expect(deps.checkout).toBe(state.checkout);
    expect(deps.prefill).toEqual({ name: 'Asha Rao', contact: '+919876543210' });
    expect(deps.balance).toEqual({ known: true, paise: 15_000 });
  });

  it('tells the top-up the balance is unknown when it could not be read', () => {
    setup({ wallet: { data: undefined, isError: true } });
    expect((state.topupDeps as UseTopupDeps).balance).toEqual({ known: false, paise: 0 });
  });

  it('sends an empty login, never a missing one, when nobody is signed in', () => {
    state.token = null;
    setup();
    expect((state.topupDeps as UseTopupDeps).token).toBe('');
  });

  it('shows a failed payment in the app dialog', () => {
    setup();
    const spec: PaymentDialogSpec = {
      tone: 'error',
      titleKey: 'wallet.paymentFailed',
      messageKey: 'wallet.dialog.failedGenericMessage',
      messageText: null,
    };
    (state.topupDeps as UseTopupDeps).onFailureDialog(spec);
    expect(state.show).toHaveBeenCalledTimes(1);
    expect(state.show).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Payment Failed', message: en.wallet.dialog.failedGenericMessage }),
    );
  });
});

describe('useWalletScreen: confirming a payment', () => {
  it('passes the confirmation state and its dismiss through', () => {
    const dismissVerify = vi.fn();
    const verify: TopupVerify = { status: 'verifying', amountPaise: 20_000 };
    const { result } = setup({ topup: { verify, dismissVerify } });
    expect(result.current.verify).toEqual({ status: 'verifying', amountPaise: 20_000 });
    act(() => result.current.dismissVerify());
    expect(dismissVerify).toHaveBeenCalledTimes(1);
  });

  it('closes the sheet as soon as the payment is confirmed, and leaves it closed afterwards', () => {
    const { result, rerender } = setup();
    act(() => result.current.hero.onAddMoney());
    expect(result.current.topup.open).toBe(true);

    state.topup = topupModel({ verify: { status: 'verifying', amountPaise: 20_000 } });
    rerender();
    expect(result.current.topup.open).toBe(false);

    state.topup = topupModel({ verify: { status: 'success', amountPaise: 20_000 } });
    rerender();
    expect(result.current.topup.open).toBe(false);

    state.topup = topupModel({ verify: null });
    rerender();
    expect(result.current.topup.open).toBe(false);

    act(() => result.current.hero.onAddMoney());
    expect(result.current.topup.open).toBe(true);
  });
});

describe('useWalletScreen: the history', () => {
  it.each(['loading', 'error', 'ready'] as const)('passes the %s status through', (status) => {
    const { result } = setup({ history: { status } });
    expect(result.current.history.status).toBe(status);
  });

  it('is empty only when it is ready and there is truly nothing', () => {
    expect(setup().result.current.history.isEmpty).toBe(true);
    expect(setup({ history: { items: [walletItem('a', 'credit_topup', 1)] } }).result.current.history.isEmpty).toBe(false);
    expect(setup({ history: { status: 'loading' } }).result.current.history.isEmpty).toBe(false);
    expect(setup({ history: { status: 'error' } }).result.current.history.isEmpty).toBe(false);
  });

  it.each([
    ['there is more and nothing is loading', {}, true],
    ['there is no more', { hasNextPage: false }, false],
    ['the next page is loading', { isFetchingNextPage: true }, false],
    ['the next page failed', { loadMoreFailed: true }, false],
  ])('watches for the end of the list when %s: %s', (_name, over, expected) => {
    const { result } = setup({ history: { hasNextPage: true, ...over } });
    expect(result.current.history.sentinelActive).toBe(expected);
  });

  it('loads more and retries through the history', () => {
    const { result, loadMore, retry } = setup({ history: { hasNextPage: true } });
    act(() => result.current.history.loadMore());
    act(() => result.current.history.retry());
    expect(loadMore).toHaveBeenCalled();
    expect(retry).toHaveBeenCalledTimes(1);
  });
});

describe('useWalletScreen: the filters', () => {
  it('narrows the history with the money filter', () => {
    const items = [walletItem('in', 'credit_topup', 2), walletItem('out', 'debit_booking', 1)];
    const { result } = setup({ history: { items } });
    expect(result.current.filters.matchCount).toBe(2);
    act(() => result.current.filters.setFlow('in'));
    expect(result.current.filters.matchCount).toBe(1);
    expect(result.current.filters.active).toBe(true);
    act(() => result.current.filters.clear());
    expect(result.current.filters.matchCount).toBe(2);
  });
});
