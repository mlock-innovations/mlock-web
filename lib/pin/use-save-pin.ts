'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PIN_STATUS_QUERY_KEY } from '@/lib/money-flow/phone-storage/query-key';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { savePin } from './save-pin';

/**
 * Saves the storage PIN. After a save the PIN status is marked out of date, so Profile and the booking flow ask
 * the server again instead of showing the old answer. A refusal from the server reaches the screen as the error.
 */
export function useSavePin() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (pin: string) => savePin(api, requireToken(token), pin),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [PIN_STATUS_QUERY_KEY[0]] });
    },
  });
}
