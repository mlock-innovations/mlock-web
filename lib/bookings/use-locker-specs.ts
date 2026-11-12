'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchLockerSpecs } from './fetch-booking-detail';
import { lockerSpecsKey } from './query-keys';

/** The full facts of the booked locker. Pass '' while the locker is not known: nothing is asked then. */
export function useLockerSpecs(lockerId: string) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: lockerSpecsKey(lockerId),
    queryFn: () => fetchLockerSpecs(api, requireToken(token), lockerId),
    enabled: ready && token !== null && lockerId !== '',
  });
}
