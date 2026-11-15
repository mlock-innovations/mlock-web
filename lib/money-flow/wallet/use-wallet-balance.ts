'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchWalletBalance } from './fetch-balance';
import { WALLET_BALANCE_QUERY_KEY } from './query-key';

/** How often the wallet page re-reads the balance while it stays open, like the phone app. */
export const WALLET_BALANCE_REFRESH_MS = 30_000;

export interface UseWalletBalanceOptions {
  /** Re-read the balance this often while the page is open. Left out, it is read once per visit. */
  readonly refreshMs?: number;
}

/**
 * The wallet balance, asked fresh every time a page opens. Pages that let a person continue only on a certain
 * balance should read it through `settledData`, so an old balance is never trusted. A page that stays open for
 * a long time (the wallet) can ask for a regular refresh; it pauses while the tab is in the background.
 */
export function useWalletBalance(options: UseWalletBalanceOptions = {}) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: WALLET_BALANCE_QUERY_KEY,
    queryFn: () => fetchWalletBalance(api, requireToken(token)),
    enabled: ready && token !== null,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchInterval: options.refreshMs ?? false,
    refetchIntervalInBackground: false,
  });
}
