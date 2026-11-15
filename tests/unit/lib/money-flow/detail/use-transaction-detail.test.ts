import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useTransactionDetail } from '@/lib/money-flow/detail/use-transaction-detail';
import { transactionDetailQueryKey } from '@/lib/money-flow/detail/query-key';
import type { DetailSource } from '@/lib/money-flow/detail/types';

interface QueryOptions {
  queryKey: readonly unknown[];
  queryFn: () => Promise<unknown>;
  enabled: boolean;
  staleTime: number;
  refetchOnMount: string;
}

const mocks = vi.hoisted(() => ({
  useQuery: vi.fn<(options: QueryOptions) => unknown>(),
  useAuth: vi.fn<() => { token: string | null; userId: string | null; ready: boolean }>(),
  loadTransactionDetail: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
  api: { get: vi.fn() },
}));

vi.mock('@tanstack/react-query', () => ({ useQuery: mocks.useQuery }));
vi.mock('@/lib/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('@/lib/api', () => ({ api: mocks.api }));
vi.mock('@/lib/money-flow/detail/load-transaction-detail', () => ({
  loadTransactionDetail: mocks.loadTransactionDetail,
}));

const ID = '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b';

function optionsOf(id: string, source: DetailSource | null): QueryOptions {
  renderHook(() => useTransactionDetail(id, source));
  const options = mocks.useQuery.mock.calls[0]?.[0];
  if (options === undefined) throw new Error('useQuery was not called');
  return options;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.useAuth.mockReturnValue({ token: 'token-1', userId: 'user-1', ready: true });
  mocks.useQuery.mockReturnValue({ status: 'pending' });
});

describe('transactionDetailQueryKey', () => {
  it('keeps each source apart, and uses "any" when the link has no source', () => {
    expect(transactionDetailQueryKey(ID, 'wallet')).toEqual(['transaction-detail', 'wallet', ID]);
    expect(transactionDetailQueryKey(ID, 'razorpay')).toEqual(['transaction-detail', 'razorpay', ID]);
    expect(transactionDetailQueryKey(ID, 'charge')).toEqual(['transaction-detail', 'charge', ID]);
    expect(transactionDetailQueryKey(ID, null)).toEqual(['transaction-detail', 'any', ID]);
  });
});

describe('useTransactionDetail', () => {
  it('uses the shared key and asks fresh every time the page opens', () => {
    const options = optionsOf(ID, 'wallet');
    expect(options.queryKey).toEqual(transactionDetailQueryKey(ID, 'wallet'));
    expect(options.staleTime).toBe(0);
    expect(options.refetchOnMount).toBe('always');
  });

  it('waits until login is ready and a token exists', () => {
    expect(optionsOf(ID, null).enabled).toBe(true);

    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({ token: 'token-1', userId: null, ready: false });
    expect(optionsOf(ID, null).enabled).toBe(false);

    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({ token: null, userId: null, ready: true });
    expect(optionsOf(ID, null).enabled).toBe(false);
  });

  it('loads through the loader with the api client, token, id and source', async () => {
    const detail = { source: 'wallet', data: { id: ID } };
    mocks.loadTransactionDetail.mockResolvedValue(detail);
    const options = optionsOf(ID, 'wallet');
    await expect(options.queryFn()).resolves.toBe(detail);
    expect(mocks.loadTransactionDetail).toHaveBeenCalledWith(mocks.api, 'token-1', ID, 'wallet');
  });

  it('passes a null source on when the link had none', async () => {
    mocks.loadTransactionDetail.mockResolvedValue(null);
    const options = optionsOf(ID, null);
    await options.queryFn();
    expect(mocks.loadTransactionDetail).toHaveBeenCalledWith(mocks.api, 'token-1', ID, null);
  });

  it('answers "not found" for a mangled id without asking the server', async () => {
    const options = optionsOf('not-an-id', 'wallet');
    await expect(options.queryFn()).resolves.toBeNull();
    expect(mocks.loadTransactionDetail).not.toHaveBeenCalled();
  });

  it('lets a failed load reach the query so the page can offer "try again"', async () => {
    const failure = new Error('network down');
    mocks.loadTransactionDetail.mockRejectedValue(failure);
    const options = optionsOf(ID, 'razorpay');
    await expect(options.queryFn()).rejects.toBe(failure);
  });

  it('returns exactly what useQuery returns', () => {
    const query = { status: 'success', data: null };
    mocks.useQuery.mockReturnValue(query);
    const { result } = renderHook(() => useTransactionDetail(ID, null));
    expect(result.current).toBe(query);
  });
});
