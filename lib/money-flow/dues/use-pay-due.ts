'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Api } from '@/lib/create-api';
import type { CheckoutPrefill, CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { refreshMoneyQueries } from '../query-keys';
import type { Sleep } from '../sleep';
import { razorpayOutcomeDialog, walletOutcomeDialog } from './outcome-dialog';
import type { DueDialogSpec } from './outcome-dialog';
import { payDueWithRazorpay } from './pay-with-razorpay';
import { payDueWithWallet } from './pay-with-wallet';
import { DUES_HISTORY_QUERY_KEY } from './query-key';

/** Which charge is being paid, and how, while a payment is running. */
export interface PayBusy {
  readonly dueId: string;
  readonly method: 'wallet' | 'razorpay';
}

export interface UsePayDueDeps {
  readonly api: Pick<Api, 'get' | 'post'>;
  readonly token: string;
  /** Opens the Razorpay window; already bound to the shop key. */
  readonly checkout: (request: CheckoutRequest) => Promise<CheckoutResult>;
  readonly prefill?: CheckoutPrefill;
  /** Shows the result to the person. Called at most once per payment attempt. */
  readonly onDialog: (spec: DueDialogSpec) => void;
  /** Replaced by a fake in tests. */
  readonly sleep?: Sleep;
}

// If something unexpected goes wrong mid-payment, money may have moved: say "check your charges", never "failed".
const UNEXPECTED_DIALOG: DueDialogSpec = {
  tone: 'info',
  titleKey: 'dues.dialog.checkTitle',
  messageKey: 'dues.dialog.checkMessage',
  messageText: null,
};

/**
 * Pays an outstanding charge from the wallet or with Razorpay, following the phone app. Only one payment can
 * run at a time: the lock closes at the instant of the first tap (a ref, not state, because state only updates
 * after the screen re-renders and two fast taps could both get through). After every attempt all money data is
 * refreshed and the result is shown, except when the person just closed the Razorpay window.
 */
export function usePayDue(deps: UsePayDueDeps) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<PayBusy | null>(null);
  const [confirming, setConfirming] = useState(false);
  const lockRef = useRef(false);
  const mountedRef = useRef(true);
  const depsRef = useRef(deps);

  useEffect(() => {
    depsRef.current = deps;
  });

  useEffect(() => {
    // Set to true here as well as false on cleanup, because development mode mounts, unmounts and re-mounts once.
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const run = useCallback(
    async (dueId: string, method: PayBusy['method'], attempt: (current: UsePayDueDeps) => Promise<DueDialogSpec | null>) => {
      if (lockRef.current) return;
      lockRef.current = true;
      setBusy({ dueId, method });
      try {
        let spec: DueDialogSpec | null;
        try {
          spec = await attempt(depsRef.current);
        } catch {
          spec = UNEXPECTED_DIALOG;
        }
        try {
          await refreshMoneyQueries(queryClient);
        } catch {
          // Not being able to refresh must never hide the result of the payment.
        }
        if (spec !== null) depsRef.current.onDialog(spec);
      } finally {
        lockRef.current = false;
        if (mountedRef.current) {
          setBusy(null);
          setConfirming(false);
        }
      }
    },
    [queryClient],
  );

  const payWithWallet = useCallback(
    (dueId: string) =>
      run(dueId, 'wallet', async (current) => walletOutcomeDialog(await payDueWithWallet(current.api, current.token, dueId))),
    [run],
  );

  const payWithRazorpay = useCallback(
    (dueId: string) =>
      run(dueId, 'razorpay', async (current) =>
        razorpayOutcomeDialog(
          await payDueWithRazorpay(
            {
              api: current.api,
              token: current.token,
              checkout: current.checkout,
              sleep: current.sleep,
              onConfirming: () => {
                if (mountedRef.current) setConfirming(true);
              },
              onHistory: (fresh) => {
                queryClient.setQueryData(DUES_HISTORY_QUERY_KEY, fresh);
              },
              shouldStop: () => !mountedRef.current,
            },
            { dueId, prefill: current.prefill },
          ),
        ),
      ),
    [run, queryClient],
  );

  return { busy, confirming, payWithWallet, payWithRazorpay };
}
