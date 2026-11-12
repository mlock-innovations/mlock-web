'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchLockerDetail } from './fetch-booking-data';
import { lockerDetailKey } from './query-keys';

/** The number and size of the booked locker. Pass '' while there is no booking: nothing is asked then. */
export function useLockerDetail(lockerId: string) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: lockerDetailKey(lockerId),
    queryFn: () => fetchLockerDetail(api, requireToken(token), lockerId),
    enabled: ready && token !== null && lockerId !== '',
  });
}
