import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/lib/i18n';
import { TransactionDetailScreen } from '@/components/transaction-detail/TransactionDetailScreen';
import type { TransactionDetail } from '@/lib/money-flow/detail/types';

const mocks = vi.hoisted(() => ({
  useTransactionDetail: vi.fn(),
  useGoBack: vi.fn(),
  goBack: vi.fn(),
  refetch: vi.fn(),
}));

vi.mock('@/lib/money-flow/detail/use-transaction-detail', () => ({
  useTransactionDetail: mocks.useTransactionDetail,
}));
vi.mock('@/lib/navigation/use-go-back', () => ({ useGoBack: mocks.useGoBack }));

const ID = '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b';

interface FakeQuery {
  isPending: boolean;
  isError: boolean;
  data: TransactionDetail | null | undefined;
  error: unknown;
  refetch: () => Promise<unknown>;
  isFetching: boolean;
}

function giveQuery(overrides: Partial<FakeQuery>): void {
  const query: FakeQuery = {
    isPending: false,
    isError: false,
    data: null,
    error: null,
    refetch: mocks.refetch,
    isFetching: false,
    ...overrides,
  };
  mocks.useTransactionDetail.mockReturnValue(query);
}

const walletDetail: TransactionDetail = {
  source: 'wallet',
  data: {
    id: ID,
    type: 'credit_topup',
    amountPaise: 5000,
    balanceAfterPaise: 12000,
    description: 'Wallet top-up',
    referenceType: null,
    createdAt: '2026-11-08T10:15:30.000Z',
    walletId: 'a1b2c3d4-0000-4000-8000-000000000000',
    referenceId: null,
  },
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.useGoBack.mockReturnValue(mocks.goBack);
  mocks.refetch.mockResolvedValue(undefined);
});

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

describe('TransactionDetailScreen header', () => {
  it('is titled Transaction History and its back button goes back', () => {
    giveQuery({ data: walletDetail });
    render(<TransactionDetailScreen id={ID} source="wallet" />);
    expect(screen.getByRole('heading', { name: 'Transaction History' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(mocks.goBack).toHaveBeenCalledTimes(1);
  });

  it('goes back to the wallet when this page was the first one opened', () => {
    giveQuery({ data: walletDetail });
    render(<TransactionDetailScreen id={ID} source="wallet" />);
    expect(mocks.useGoBack).toHaveBeenCalledWith('/wallet');
  });
});

describe('TransactionDetailScreen states', () => {
  it('asks the data hook for this id and source', () => {
    giveQuery({ data: walletDetail });
    render(<TransactionDetailScreen id={ID} source="razorpay" />);
    expect(mocks.useTransactionDetail).toHaveBeenCalledWith(ID, 'razorpay');
  });

  it('shows a loading spinner while the transaction is being fetched', () => {
    giveQuery({ isPending: true, data: undefined });
    render(<TransactionDetailScreen id={ID} source={null} />);
    expect(screen.getByRole('status', { name: i18n.t('common.loading') })).toBeTruthy();
    expect(screen.queryByText('Transaction not found')).toBeNull();
  });

  it('shows the transaction once it has loaded', () => {
    giveQuery({ data: walletDetail });
    render(<TransactionDetailScreen id={ID} source="wallet" />);
    expect(screen.getAllByText('+₹50').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Transaction info' })).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('offers to try again when loading failed, and does not call it "not found"', () => {
    giveQuery({ isError: true, data: undefined, error: new Error('network down') });
    render(<TransactionDetailScreen id={ID} source="wallet" />);
    expect(screen.queryByText('Transaction not found')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: i18n.t('errorState.tryAgain') }));
    expect(mocks.refetch).toHaveBeenCalledTimes(1);
  });

  it('says plainly that the transaction was not found, with a way back', () => {
    giveQuery({ data: null });
    render(<TransactionDetailScreen id={ID} source="wallet" />);
    expect(screen.getByRole('heading', { name: 'Transaction not found' })).toBeTruthy();
    expect(screen.getByText(/may have been removed|link is not correct/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: i18n.t('errorState.tryAgain') })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(mocks.goBack).toHaveBeenCalledTimes(1);
  });

  it('writes the not-found page in Hindi too, with no raw key', async () => {
    await i18n.changeLanguage('hi');
    giveQuery({ data: null });
    const { container } = render(<TransactionDetailScreen id={ID} source="wallet" />);
    const title = i18n.t('detail.notFound.title');
    expect(title).not.toBe('detail.notFound.title');
    expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    expect(container.textContent ?? '').not.toMatch(/\bdetail\.[a-zA-Z_.]+/);
  });
});
