'use client';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { useDuesHistory } from '../dues/use-dues-history';
import { buildUnifiedHistory } from './build-unified-history';
import { fetchRazorpayPayments } from './fetch-razorpay-payments';
import { fetchTransactionsPage } from './fetch-transactions-page';
import { nextTransactionsPage } from './next-page';
import { RAZORPAY_PAYMENTS_QUERY_KEY, TRANSACTIONS_QUERY_KEY } from './query-keys';
import type { HistoryItem } from './types';

export interface UnifiedHistory {
  /**
   * 'ready' only when the wallet ledger, the card and UPI payments and the charges history have ALL loaded.
   * A history with rows missing would be a wrong history, so if any of the three failed the status is 'error'.
   */
  readonly status: 'loading' | 'error' | 'ready';
  /** Newest first. Empty unless the status is 'ready', so a partial list is never shown. */
  readonly items: readonly HistoryItem[];
  readonly hasNextPage: boolean;
  readonly isFetchingNextPage: boolean;
  /** The next page of the ledger failed; the rows already loaded are still good. */
  readonly loadMoreFailed: boolean;
  /** Asks for the next page of the ledger. Also what "try again" calls after a failed page. */
  readonly loadMore: () => void;
  /** Asks again for all three sources. */
  readonly retry: () => void;
}

/** Everything the wallet history list needs: the three kinds of payment merged into one list, with paging. */
export function useUnifiedHistory(): UnifiedHistory {
  const { token, ready } = useAuth();
  const enabled = ready && token !== null;

  const ledger = useInfiniteQuery({
    queryKey: TRANSACTIONS_QUERY_KEY,
    queryFn: ({ pageParam }) => fetchTransactionsPage(api, requireToken(token), pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => nextTransactionsPage(last),
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const payments = useQuery({
    queryKey: RAZORPAY_PAYMENTS_QUERY_KEY,
    queryFn: () => fetchRazorpayPayments(api, requireToken(token)),
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const dues = useDuesHistory();

  const ledgerData = ledger.data;
  const paymentsData = payments.data;
  const duesData = dues.data;

  const loaded = ledgerData !== undefined && paymentsData !== undefined && duesData !== undefined;
  const failed =
    (ledger.isError && ledgerData === undefined) ||
    (payments.isError && paymentsData === undefined) ||
    (dues.isError && duesData === undefined);
  const status: UnifiedHistory['status'] = loaded ? 'ready' : failed ? 'error' : 'loading';

  const items = useMemo<readonly HistoryItem[]>(() => {
    if (ledgerData === undefined || paymentsData === undefined || duesData === undefined) return [];
    return buildUnifiedHistory({
      walletTransactions: ledgerData.pages.flatMap((page) => page.transactions),
      razorpayPayments: paymentsData,
      duesHistory: duesData,
    });
  }, [ledgerData, paymentsData, duesData]);

  const { hasNextPage, isFetchingNextPage, fetchNextPage, refetch: refetchLedger } = ledger;
  const { refetch: refetchPayments } = payments;
  const { refetch: refetchDues } = dues;

  const loadMore = useCallback((): void => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const retry = useCallback((): void => {
    void refetchLedger();
    void refetchPayments();
    void refetchDues();
  }, [refetchLedger, refetchPayments, refetchDues]);

  return {
    status,
    items,
    hasNextPage,
    isFetchingNextPage,
    loadMoreFailed: ledger.isFetchNextPageError,
    loadMore,
    retry,
  };
}
