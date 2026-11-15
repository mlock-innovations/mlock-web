import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WalletScreen } from '@/components/wallet-screen/WalletScreen';
import type { WalletScreenModel } from '@/components/wallet-screen/useWalletScreen';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { formatPaise } from '@/lib/money-flow/format-paise';
import type { HistoryRow } from '@/lib/money-flow/history/group-by-day';
import type { HistoryFiltersModel } from '@/lib/money-flow/history/use-history-filters';
import type { HistoryItem } from '@/lib/money-flow/history/types';

const state = vi.hoisted(() => ({
  screen: {} as unknown,
  sentinel: undefined as unknown,
}));

vi.mock('@/components/wallet-screen/useWalletScreen', () => ({ useWalletScreen: () => state.screen }));
vi.mock('@/components/lists/LoadMoreSentinel', () => ({
  LoadMoreSentinel: (props: unknown) => {
    state.sentinel = props;
    return null;
  },
}));

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

function walletItem(id: string): HistoryItem {
  return {
    source: 'wallet',
    sortTime: Date.UTC(2026, 10, 8, 10, 0, 0),
    data: {
      id,
      type: 'credit_topup',
      amountPaise: 20_000,
      balanceAfterPaise: 35_000,
      description: null,
      referenceType: null,
      createdAt: '2026-11-08T10:00:00.000Z',
    },
  };
}

const ROWS: HistoryRow[] = [
  { kind: 'header', key: 'h-0-Today', label: 'Today' },
  { kind: 'item', key: 'wallet-w1', item: walletItem('w1') },
];

interface Over {
  hero?: Partial<WalletScreenModel['hero']>;
  topup?: Partial<WalletScreenModel['topup']>;
  verify?: WalletScreenModel['verify'];
  history?: Partial<WalletScreenModel['history']>;
  filters?: Partial<HistoryFiltersModel>;
}

function build(over: Over = {}) {
  const fns = {
    onAddMoney: vi.fn(),
    onRetry: vi.fn(),
    onClose: vi.fn(),
    dismissVerify: vi.fn(),
    loadMore: vi.fn(),
    retry: vi.fn(),
    setFlow: vi.fn(),
    setType: vi.fn(),
    clear: vi.fn(),
    setPreset: vi.fn(),
    setCustomText: vi.fn(),
    submit: vi.fn(),
  };
  const model: WalletScreenModel = {
    hero: {
      balance: { status: 'ready', paise: 15_000, locked: false },
      dues: { due: false, pendingTotalPaise: 0 },
      onRetry: fns.onRetry,
      onAddMoney: fns.onAddMoney,
      ...over.hero,
    },
    topup: {
      open: false,
      onClose: fns.onClose,
      balancePaise: 15_000,
      balanceKnown: true,
      model: {
        presetRupees: null,
        inputText: '',
        setPreset: fns.setPreset,
        setCustomText: fns.setCustomText,
        check: { ok: false, reason: 'enter-amount' },
        submit: fns.submit,
        isRunning: false,
        checkoutOpen: false,
      },
      ...over.topup,
    },
    verify: over.verify ?? null,
    dismissVerify: fns.dismissVerify,
    history: {
      status: 'ready',
      isEmpty: false,
      isFetchingNextPage: false,
      loadMoreFailed: false,
      sentinelActive: false,
      loadMore: fns.loadMore,
      retry: fns.retry,
      ...over.history,
    },
    filters: {
      flow: 'all',
      type: 'all',
      setFlow: fns.setFlow,
      setType: fns.setType,
      clear: fns.clear,
      active: false,
      rows: ROWS,
      matchCount: 1,
      noMatch: false,
      ...over.filters,
    },
  };
  state.screen = model;
  render(<WalletScreen />);
  return fns;
}

describe('WalletScreen: the frame', () => {
  it('is titled MLock Wallet in the shared page header', () => {
    build();
    expect(screen.getByRole('heading', { level: 1, name: en.wallet.title })).toBeTruthy();
  });

  it('shows the balance, and Add Money opens the top-up', () => {
    const { onAddMoney } = build();
    expect(screen.getByText(formatPaise(15_000))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add Money' }));
    expect(onAddMoney).toHaveBeenCalledTimes(1);
  });

  it('keeps the balance and the filters on screen when the history failed to load', () => {
    build({ history: { status: 'error' } });
    expect(screen.getByText(formatPaise(15_000))).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Money in' })).toBeTruthy();
  });

  it('has a Transaction History section with the filters under its title', () => {
    build();
    expect(screen.getByRole('heading', { level: 2, name: en.wallet.transactionHistory })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'All' })).toBeTruthy();
  });
});

describe('WalletScreen: the filters are wired to the history', () => {
  it('reports the money choice', () => {
    const { setFlow } = build();
    fireEvent.click(screen.getByRole('button', { name: 'Money in' }));
    expect(setFlow).toHaveBeenCalledWith('in');
  });

  it('reports the chosen type from the sheet', () => {
    const { setType } = build();
    fireEvent.click(screen.getByRole('button', { name: en.wallet.filter.title }));
    fireEvent.click(screen.getByRole('radio', { name: 'Refunds & cashback' }));
    expect(setType).toHaveBeenCalledWith('refunds');
  });
});

describe('WalletScreen: the history list', () => {
  it('shows a spinner while the history loads', () => {
    build({ history: { status: 'loading' }, filters: { rows: [], matchCount: 0 } });
    expect(screen.getByRole('status', { name: en.common.loading })).toBeTruthy();
  });

  it('says the history could not load, and Retry asks again', () => {
    const { retry } = build({ history: { status: 'error' }, filters: { rows: [], matchCount: 0 } });
    expect(screen.getByText(en.wallet.loadError)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: en.common.retry }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('says there are no transactions yet when there truly are none', () => {
    build({ history: { isEmpty: true }, filters: { rows: [], matchCount: 0 } });
    expect(screen.getByText(en.wallet.noTransactions)).toBeTruthy();
  });

  it('shows each day heading and each transaction as a link to its detail', () => {
    build();
    expect(screen.getByRole('heading', { level: 3, name: 'Today' })).toBeTruthy();
    const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(hrefs).toContain('/wallet/w1?source=wallet');
  });
});

describe('WalletScreen: when a filter leaves nothing', () => {
  const NONE = { rows: [] as HistoryRow[], matchCount: 0, active: true, noMatch: true };

  it('says nothing matches, and Clear filters removes the filters', () => {
    const { clear } = build({ filters: NONE });
    expect(screen.getByText(en.wallet.noMatch)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: en.wallet.clearFilters }));
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('shows a spinner, not "nothing matches", while an older page is still being searched', () => {
    build({ filters: NONE, history: { isFetchingNextPage: true } });
    expect(screen.queryByText(en.wallet.noMatch)).toBeNull();
    expect(screen.getByRole('status', { name: en.common.loading })).toBeTruthy();
  });

  it('says more could not be loaded, and Retry asks for it again', () => {
    const { loadMore } = build({ filters: NONE, history: { loadMoreFailed: true } });
    expect(screen.queryByText(en.wallet.noMatch)).toBeNull();
    expect(screen.getByText(en.wallet.loadMoreFailed)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: en.common.retry }));
    expect(loadMore).toHaveBeenCalledTimes(1);
  });
});

describe('WalletScreen: paging', () => {
  it('shows a small spinner under the list while the next page loads', () => {
    build({ history: { isFetchingNextPage: true } });
    expect(screen.getByRole('status', { name: en.common.loading })).toBeTruthy();
  });

  it('says more could not be loaded under the list, and Retry asks again', () => {
    const { loadMore } = build({ history: { loadMoreFailed: true } });
    expect(screen.getByText(en.wallet.loadMoreFailed)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: en.common.retry }));
    expect(loadMore).toHaveBeenCalledTimes(1);
  });

  it('watches the end of the list to load the next page', () => {
    const { loadMore } = build({ history: { sentinelActive: true }, filters: { matchCount: 7 } });
    const props = state.sentinel as { active: boolean; resetKey: number; onVisible: () => void };
    expect(props.active).toBe(true);
    expect(props.resetKey).toBe(7);
    props.onVisible();
    expect(loadMore).toHaveBeenCalledTimes(1);
  });
});

describe('WalletScreen: the top-up sheet and the confirming dialog', () => {
  it('has no sheet until the top-up is open, then shows it', () => {
    build();
    expect(screen.queryByRole('heading', { name: 'Add Money' })).toBeNull();
    cleanup();
    build({ topup: { open: true } });
    expect(screen.getByRole('heading', { name: 'Add Money' })).toBeTruthy();
  });

  it('shows no confirming dialog until a payment is being confirmed', () => {
    build();
    expect(screen.queryByText(en.paymentVerifying.verifyingTitle)).toBeNull();
  });

  it('shows the confirming dialog while a payment is confirmed', () => {
    build({ verify: { status: 'verifying', amountPaise: 20_000 } });
    expect(screen.getByText(en.paymentVerifying.verifyingTitle)).toBeTruthy();
  });

  it('lets the person dismiss the "still processing" message', () => {
    const { dismissVerify } = build({ verify: { status: 'error', amountPaise: 20_000 } });
    fireEvent.click(screen.getByRole('button', { name: en.common.ok }));
    expect(dismissVerify).toHaveBeenCalledTimes(1);
  });
});

describe('WalletScreen: what stays in place while the list scrolls', () => {
  it('pins the header, the balance card and the filters together', () => {
    build();
    const pinned = screen.getByTestId('wallet-pinned');
    expect(pinned.className).toContain('sticky');
    expect(within(pinned).getByRole('heading', { level: 1, name: en.wallet.title })).toBeTruthy();
    expect(within(pinned).getByText(formatPaise(15_000))).toBeTruthy();
    expect(within(pinned).getByRole('heading', { level: 2, name: en.wallet.transactionHistory })).toBeTruthy();
    expect(within(pinned).getByRole('button', { name: 'Money in' })).toBeTruthy();
    expect(within(pinned).getByRole('button', { name: en.wallet.filter.title })).toBeTruthy();
  });

  it('leaves only the history to scroll', () => {
    build();
    const pinned = screen.getByTestId('wallet-pinned');
    expect(within(pinned).queryByRole('heading', { level: 3, name: 'Today' })).toBeNull();
    const rowLinks = screen
      .getAllByRole('link')
      .filter((link) => (link.getAttribute('href') ?? '').startsWith('/wallet/'));
    expect(rowLinks.length).toBeGreaterThan(0);
    for (const link of rowLinks) expect(pinned.contains(link)).toBe(false);
  });

  it('keeps the balance card\'s top margin inside the white block, so no gap shows the history scrolling underneath', () => {
    build();
    const pinned = screen.getByTestId('wallet-pinned');
    const card = within(pinned).getByText(formatPaise(15_000)).closest('section');
    const whiteBlock = card?.parentElement;
    expect(whiteBlock?.className).toContain('bg-white');
    expect(whiteBlock?.className).toContain('flow-root');
  });
});

describe('WalletScreen: Hindi', () => {
  it('shows the title, the section and the empty message in Hindi', async () => {
    await i18n.changeLanguage('hi');
    build({ history: { isEmpty: true }, filters: { rows: [], matchCount: 0 } });
    expect(screen.getByRole('heading', { level: 1, name: hi.wallet.title })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: hi.wallet.transactionHistory })).toBeTruthy();
    expect(screen.getByText(hi.wallet.noTransactions)).toBeTruthy();
  });
});
