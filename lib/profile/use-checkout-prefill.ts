'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { CheckoutPrefill } from '@/lib/payments/checkout-types';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchCheckoutPrefill } from './checkout-prefill';

/**
 * Kept under the profile's own name ("user-profile"), so saving the profile refreshes it too, but as a
 * separate entry, so it can never be mixed up with the copy the Profile page keeps.
 */
export const CHECKOUT_PREFILL_QUERY_KEY = ['user-profile', 'prefill'] as const;

const FIVE_MINUTES_MS = 5 * 60 * 1000;

/**
 * The person's name, email and phone for the payment window, or undefined while it loads or if it cannot be
 * loaded. It never blocks a payment: without it, Razorpay simply asks for those details itself.
 */
export function useCheckoutPrefill(): CheckoutPrefill | undefined {
  const { token, ready } = useAuth();
  const query = useQuery({
    queryKey: CHECKOUT_PREFILL_QUERY_KEY,
    queryFn: () => fetchCheckoutPrefill(api, requireToken(token)),
    enabled: ready && token !== null,
    staleTime: FIVE_MINUTES_MS,
    retry: false,
  });
  return query.data;
}
