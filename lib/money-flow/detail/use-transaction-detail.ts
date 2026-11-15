'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { isValidDetailId } from './link-params';
import { loadTransactionDetail } from './load-transaction-detail';
import { transactionDetailQueryKey } from './query-key';
import type { DetailSource, TransactionDetail } from './types';

/**
 * One transaction for the detail page, asked fresh every time the page opens because a payment's status can
 * change after the first look. The data is null when the transaction does not exist (or the link is mangled);
 * a real failure arrives as an error, so the page can tell "not found" and "could not load" apart.
 */
export function useTransactionDetail(id: string, source: DetailSource | null) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: transactionDetailQueryKey(id, source),
    queryFn: async (): Promise<TransactionDetail | null> => {
      if (isValidDetailId(id) === false) return null;
      return loadTransactionDetail(api, requireToken(token), id, source);
    },
    enabled: ready && token !== null,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
