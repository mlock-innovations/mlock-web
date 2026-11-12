'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Check } from '@/lib/money-flow/booking-gates/booking-gate';
import { fetchHasActiveBooking, fetchHasPendingDue } from '@/lib/money-flow/booking-gates/fetch-gate-checks';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { STATION_QUERY_KEYS } from './query-keys';
import { toCheck } from './query-check';

export interface GateChecks {
  readonly activeBooking: Check;
  readonly pendingDue: Check;
  /** Asks both questions again. */
  readonly recheck: () => Promise<void>;
}

/**
 * Two yes/no questions asked before someone may pick a locker: do they already have a booking, and do they owe
 * an outstanding charge. Both are asked fresh each time the page opens, and an answer that is old or failed
 * counts as "unknown", never as "no".
 */
export function useGateChecks(): GateChecks {
  const { token, ready } = useAuth();
  const enabled = ready && token !== null;
  const activeBooking = useQuery({
    queryKey: STATION_QUERY_KEYS.activeBookingCheck,
    queryFn: () => fetchHasActiveBooking(api, requireToken(token)),
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const pendingDue = useQuery({
    queryKey: STATION_QUERY_KEYS.pendingDueCheck,
    queryFn: () => fetchHasPendingDue(api, requireToken(token)),
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  return {
    activeBooking: toCheck(activeBooking),
    pendingDue: toCheck(pendingDue),
    recheck: async () => {
      await Promise.all([activeBooking.refetch(), pendingDue.refetch()]);
    },
  };
}
