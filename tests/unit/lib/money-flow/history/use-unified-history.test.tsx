import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Due, DuesHistory } from '@/lib/money-flow/dues/types';
import { fetchRazorpayPayments } from '@/lib/money-flow/history/fetch-razorpay-payments';
import { fetchTransactionsPage } from '@/lib/money-flow/history/fetch-transactions-page';
import type { RazorpayPayment, TransactionsPage, WalletTransaction } from '@/lib/money-flow/history/types';
import { useUnifiedHistory } from '@/lib/money-flow/history/use-unified-history';

const { auth, dues } = vi.hoisted(() => ({
  auth: { value: { token: 'tok' as string | null, ready: true } },
  dues: { value: undefined as unknown },
}));

vi.mock('@/lib/api', () => ({ api: { get: vi.fn() } }));
vi.mock('@/lib/useAuth', () => ({ useAuth: () => auth.value }));
vi.mock('@/lib/money-flow/dues/use-dues-history', () => ({ useDuesHistory: () => dues.value }));
vi.mock('@/lib/money-flow/history/fetch-transactions-page', () => ({ fetchTransactionsPage: vi.fn() }));
vi.mock('@/lib/money-flow/history/fetch-razorpay-payments', () => ({ fetchRazorpayPayments: vi.fn() }));

function tx(id: string, createdAt: string): WalletTransaction {
  return { id, type: 'credit_topup', amountPaise: 5000, balanceAfterPaise: 5000, description: null, referenceType: null, createdAt };
}

function rzp(id: string, createdAt: string): RazorpayPayment {
  return { id, bookingId: 'b1', amountPaise: 1500, status: 'captured', paymentMethod: 'upi', razorpayPaymentId: null, capturedAt: null, createdAt };
}

function page(transactions: WalletTransaction[], total: number, pageNumber: number, limit: number): TransactionsPage {
  return { transactions, total, page: pageNumber, limit };
}

const clearedDue: Due = {
  id: 'd1',
  bookingId: 'b1',
  invoiceNumber: 'INV-1',
  totalDuePaise: 3000,
  amountPaidPaise: 3000,
  reason: 'overtime_shortfall',
  status: 'cleared',
  createdAt: '2026-11-01T10:00:00Z',
  clearedAt: '2026-11-01T10:05:00Z',
  payments: [{ id: 'cp1', amountPaise: 3000, paymentMethod: 'razorpay', razorpayPaymentId: 'pay_1', createdAt: '2026-11-01T10:05:00Z' }],
};
const duesHistory: DuesHistory = { dues: [clearedDue], pendingTotalPaise: 0, walletCharges: [] };

const duesRefetch = vi.fn();

function duesReady(): void {
  dues.value = { data: duesHistory, isError: false, isPending: false, refetch: duesRefetch };
}

function renderHistory() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useUnifiedHistory(), { wrapper });
}

function keys(items: ReadonlyArray<{ source: string; data: { id: string } }>): string[] {
  return items.map((item) => `${item.source}-${item.data.id}`);
}

beforeEach(() => {
  vi.mocked(fetchTransactionsPage).mockReset();
  vi.mocked(fetchRazorpayPayments).mockReset();
  duesRefetch.mockReset();
  auth.value = { token: 'tok', ready: true };
  duesReady();
  vi.mocked(fetchTransactionsPage).mockResolvedValue(page([tx('t1', '2026-11-03T10:00:00Z')], 1, 1, 20));
  vi.mocked(fetchRazorpayPayments).mockResolvedValue([rzp('r1', '2026-11-04T10:00:00Z')]);
});

describe('useUnifiedHistory', () => {
  it('stays loading until all three sources have answered', async () => {
    dues.value = { data: undefined, isError: false, isPending: true, refetch: duesRefetch };
    const { result } = renderHistory();
    await waitFor(() => expect(vi.mocked(fetchRazorpayPayments)).toHaveBeenCalled());
    expect(result.current.status).toBe('loading');
    expect(result.current.items).toHaveLength(0);
  });

  it('merges the three sources into one list, newest first', async () => {
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(keys(result.current.items)).toEqual(['razorpay-r1', 'wallet-t1', 'charge-cp1']);
  });

  it('is an error, not a partial list, when the first ledger page fails', async () => {
    vi.mocked(fetchTransactionsPage).mockRejectedValue(new Error('down'));
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.items).toHaveLength(0);
  });

  it('is an error when the card and UPI payments fail', async () => {
    vi.mocked(fetchRazorpayPayments).mockRejectedValue(new Error('down'));
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('is an error when the charges history fails', async () => {
    dues.value = { data: undefined, isError: true, isPending: false, refetch: duesRefetch };
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('asks again for everything when retry is pressed', async () => {
    vi.mocked(fetchTransactionsPage).mockRejectedValueOnce(new Error('down'));
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('error'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(vi.mocked(fetchTransactionsPage)).toHaveBeenCalledTimes(2);
    expect(duesRefetch).toHaveBeenCalledTimes(1);
  });

  it('loads the next page and adds its rows', async () => {
    vi.mocked(fetchTransactionsPage)
      .mockResolvedValueOnce(page([tx('t1', '2026-11-03T10:00:00Z')], 2, 1, 1))
      .mockResolvedValueOnce(page([tx('t2', '2026-11-02T10:00:00Z')], 2, 2, 1));
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.hasNextPage).toBe(true);
    act(() => result.current.loadMore());
    await waitFor(() => expect(keys(result.current.items)).toContain('wallet-t2'));
    expect(vi.mocked(fetchTransactionsPage).mock.calls[1]?.[1]).toBe('tok');
    expect(vi.mocked(fetchTransactionsPage).mock.calls[1]?.[2]).toBe(2);
    expect(result.current.hasNextPage).toBe(false);
  });

  it('keeps the rows already loaded, and says so, when the next page fails', async () => {
    vi.mocked(fetchTransactionsPage)
      .mockResolvedValueOnce(page([tx('t1', '2026-11-03T10:00:00Z')], 2, 1, 1))
      .mockRejectedValueOnce(new Error('down'));
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.loadMoreFailed).toBe(true));
    expect(result.current.status).toBe('ready');
    expect(keys(result.current.items)).toContain('wallet-t1');
  });

  it('does nothing when there is no next page', async () => {
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.hasNextPage).toBe(false);
    act(() => result.current.loadMore());
    expect(vi.mocked(fetchTransactionsPage)).toHaveBeenCalledTimes(1);
  });

  it('asks the server for nothing without a signed-in token', async () => {
    auth.value = { token: null, ready: true };
    const { result } = renderHistory();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(vi.mocked(fetchTransactionsPage)).not.toHaveBeenCalled();
    expect(vi.mocked(fetchRazorpayPayments)).not.toHaveBeenCalled();
    expect(result.current.status).toBe('loading');
  });
});
