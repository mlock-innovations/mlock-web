'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Api } from '@/lib/create-api';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { CheckoutPrefill, CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import type { PaymentDialogSpec } from '../payment-dialog-spec';
import { refreshMoneyQueries } from '../query-keys';
import type { Sleep } from '../sleep';
import { topupConfirmationStatus, topupFailureDialog } from './outcome-dialog';
import type { TopupConfirmationStatus } from './outcome-dialog';
import { WALLET_BALANCE_QUERY_KEY } from './query-key';
import { runTopupFlow } from './topup-flow';
import type { TopupFlowOutcome } from './topup-flow';
import { amountPaiseFromChoice, checkTopupAmount, sanitizeAmountInput } from './topup-amount';

export interface UseTopupDeps {
  readonly api: Pick<Api, 'get' | 'post'>;
  readonly token: string;
  /** Opens the Razorpay window; already bound to the shop key. */
  readonly checkout: (request: CheckoutRequest) => Promise<CheckoutResult>;
  readonly prefill?: CheckoutPrefill;
  /** The wallet balance the checks use. When known is false the balance could not be read. */
  readonly balance: { readonly known: boolean; readonly paise: number };
  /** Shows a failed payment to the person. Called at most once per attempt. */
  readonly onFailureDialog: (spec: PaymentDialogSpec) => void;
  /** Replaced by a fake in tests. */
  readonly sleep?: Sleep;
}

/** The state of the confirming dialog: null while it is not on screen. */
export type TopupVerify = {
  readonly status: 'verifying' | TopupConfirmationStatus;
  readonly amountPaise: number;
} | null;

/**
 * Money may have moved if something unexpected broke after the payment was taken, so that case says
 * "still processing", never "failed". This is for the case where the payment never got that far.
 */
const UNEXPECTED_FAILURE: TopupFlowOutcome = { kind: 'payment-failed', description: null };

/**
 * A wallet top-up, following the phone app. It holds the chosen amount, checks it as the person picks or types
 * (the screen shows the result and disables Add), and runs the payment. Only one payment can run at a time.
 * After every attempt all money data is refreshed. A payment that was taken clears the amount and opens the
 * confirming dialog; a failed one keeps the amount so trying again is one tap.
 */
export function useTopup(deps: UseTopupDeps) {
  const queryClient = useQueryClient();
  const flight = useSingleFlight();
  const [presetRupees, setPresetRupees] = useState<number | null>(null);
  const [customText, setCustomTextState] = useState('');
  const [verify, setVerify] = useState<TopupVerify>(null);
  // True from the moment Razorpay is asked to open until the whole attempt is over. The sheet hides itself
  // meanwhile: an open sheet blocks taps outside it, and Razorpay's window is outside it.
  const [checkoutOpen, setCheckoutOpen] = useState(false);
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

  const setPreset = useCallback((rupees: number) => {
    setPresetRupees(rupees);
    setCustomTextState('');
  }, []);

  const setCustomText = useCallback((text: string) => {
    setCustomTextState(sanitizeAmountInput(text));
    setPresetRupees(null);
  }, []);

  const dismissVerify = useCallback(() => setVerify(null), []);

  const { known, paise } = deps.balance;
  const amountPaise = amountPaiseFromChoice({ presetRupees, customText });
  const check = useMemo(
    () => checkTopupAmount({ amountPaise, balance: { known, paise } }),
    [amountPaise, known, paise],
  );

  const submit = useCallback(async (): Promise<void> => {
    if (!check.ok) return;
    const chosenPaise = check.amountPaise;
    await flight.run(async () => {
      try {
        const current = depsRef.current;
        let confirmingSeen = false;
        let outcome: TopupFlowOutcome | null = null;
        try {
          outcome = await runTopupFlow(
            {
              api: current.api,
              token: current.token,
              checkout: (request) => {
                if (mountedRef.current) setCheckoutOpen(true);
                return current.checkout(request);
              },
              sleep: current.sleep,
              shouldStop: () => !mountedRef.current,
              onConfirming: () => {
                confirmingSeen = true;
                if (mountedRef.current) setVerify({ status: 'verifying', amountPaise: chosenPaise });
              },
              onBalance: (balance) => {
                queryClient.setQueryData(WALLET_BALANCE_QUERY_KEY, balance);
              },
            },
            { amountPaise: chosenPaise, balanceBeforePaise: current.balance.paise, prefill: current.prefill },
          );
        } catch {
          outcome = null;
        }

        try {
          await refreshMoneyQueries(queryClient);
        } catch {
          // Not being able to refresh must never hide the result of the payment.
        }

        // Something unexpected after the payment was taken: say "still processing", never "failed".
        const status: TopupConfirmationStatus | null =
          outcome === null ? (confirmingSeen ? 'error' : null) : topupConfirmationStatus(outcome);

        if (status !== null) {
          if (mountedRef.current) {
            setPresetRupees(null);
            setCustomTextState('');
            const taken = outcome !== null && 'amountPaise' in outcome ? outcome.amountPaise : chosenPaise;
            setVerify({ status, amountPaise: taken });
          }
          return;
        }

        const spec = topupFailureDialog(outcome ?? UNEXPECTED_FAILURE);
        if (spec !== null) depsRef.current.onFailureDialog(spec);
      } finally {
        if (mountedRef.current) setCheckoutOpen(false);
      }
    });
  }, [check, flight, queryClient]);

  return {
    presetRupees,
    inputText: presetRupees !== null ? String(presetRupees) : customText,
    setPreset,
    setCustomText,
    check,
    submit,
    isRunning: flight.isRunning,
    checkoutOpen,
    verify,
    dismissVerify,
  };
}
