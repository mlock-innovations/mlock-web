'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppDialog } from '@/components/dialogs/AppDialog';
import { api } from '@/lib/api';
import { detailLocale } from '@/lib/bookings/detail-dates';
import { useDayText } from '@/lib/dates/use-day-text';
import type { DetailLocale } from '@/lib/bookings/detail-dates';
import { buildDuesHistoryRows } from '@/lib/money-flow/dues/history-rows';
import type { DuesHistoryRow } from '@/lib/money-flow/dues/history-rows';
import type { DueDialogSpec } from '@/lib/money-flow/dues/outcome-dialog';
import { splitDues } from '@/lib/money-flow/dues/pay-options';
import type { Due } from '@/lib/money-flow/dues/types';
import { useDuesHistory } from '@/lib/money-flow/dues/use-dues-history';
import { usePayDue } from '@/lib/money-flow/dues/use-pay-due';
import type { PayBusy } from '@/lib/money-flow/dues/use-pay-due';
import { useWalletBalance } from '@/lib/money-flow/wallet/use-wallet-balance';
import type { WalletBalance } from '@/lib/money-flow/wallet/types';
import { createCheckout, prepareCheckout } from '@/lib/payments/razorpay-checkout';
import { useAuth } from '@/lib/useAuth';
import { paymentDialogOptions } from '@/components/dialogs/payment-dialog-options';

// Created once, like the booking payment page does: it is bound to the shop key.
const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '';
const checkout = createCheckout(RAZORPAY_KEY_ID);

/** Everything the Outstanding Charges screen needs, so the screen itself only has to draw it. */
export interface DuesScreenModel {
  readonly status: 'loading' | 'error' | 'ready';
  readonly retry: () => void;
  /** Charges still to be paid. */
  readonly pending: readonly Due[];
  /** What is owed in total, as worked out by the server. */
  readonly pendingTotalPaise: number;
  /** The "Previous charges" list, newest first, with day headings. */
  readonly historyRows: readonly DuesHistoryRow[];
  /** Null until the wallet has loaded. */
  readonly wallet: WalletBalance | null;
  readonly busy: PayBusy | null;
  readonly confirming: boolean;
  readonly payWithWallet: (dueId: string) => void;
  readonly payWithRazorpay: (dueId: string) => void;
  readonly locale: DetailLocale;
}

export function useDuesScreen(): DuesScreenModel {
  const { t, i18n } = useTranslation();
  const { token } = useAuth();
  const { show } = useAppDialog();
  const history = useDuesHistory();
  const walletQuery = useWalletBalance();
  const data = history.data;
  const dayText = useDayText();

  const onDialog = useCallback((spec: DueDialogSpec) => show(paymentDialogOptions(spec, t)), [show, t]);
  // The pay buttons only exist once the charges have loaded, which needs a token, so '' is never actually sent.
  const pay = usePayDue({ api, token: token ?? '', checkout, onDialog });

  const pending = useMemo(() => (data === undefined ? [] : splitDues(data.dues).pending), [data]);
  const historyRows = useMemo(
    () =>
      data === undefined ? [] : buildDuesHistoryRows({ dues: data.dues, walletCharges: data.walletCharges, dayText }),
    [data, dayText],
  );

  const hasPending = pending.length > 0;
  useEffect(() => {
    // Load the payment window's script ahead of time, so it opens straight away when asked.
    if (hasPending && RAZORPAY_KEY_ID !== '') void prepareCheckout();
  }, [hasPending]);

  const payWithWallet = useCallback(
    (dueId: string) => {
      void pay.payWithWallet(dueId);
    },
    [pay],
  );
  const payWithRazorpay = useCallback(
    (dueId: string) => {
      void pay.payWithRazorpay(dueId);
    },
    [pay],
  );

  return {
    status: data !== undefined ? 'ready' : history.isError ? 'error' : 'loading',
    retry: () => {
      void history.refetch();
    },
    pending,
    pendingTotalPaise: data?.pendingTotalPaise ?? 0,
    historyRows,
    wallet: walletQuery.data ?? null,
    busy: pay.busy,
    confirming: pay.confirming,
    payWithWallet,
    payWithRazorpay,
    locale: detailLocale(i18n.language),
  };
}
