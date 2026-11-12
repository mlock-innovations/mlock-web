'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppDialog } from '@/components/dialogs/AppDialog';
import { paymentDialogOptions } from '@/components/dialogs/payment-dialog-options';
import { api } from '@/lib/api';
import { useDayText } from '@/lib/dates/use-day-text';
import { useDuesHistory } from '@/lib/money-flow/dues/use-dues-history';
import { useHistoryFilters } from '@/lib/money-flow/history/use-history-filters';
import type { HistoryFiltersModel } from '@/lib/money-flow/history/use-history-filters';
import { useUnifiedHistory } from '@/lib/money-flow/history/use-unified-history';
import type { PaymentDialogSpec } from '@/lib/money-flow/payment-dialog-spec';
import { useTopup } from '@/lib/money-flow/wallet/use-topup';
import type { TopupVerify } from '@/lib/money-flow/wallet/use-topup';
import { WALLET_BALANCE_REFRESH_MS, useWalletBalance } from '@/lib/money-flow/wallet/use-wallet-balance';
import { createCheckout, prepareCheckout } from '@/lib/payments/razorpay-checkout';
import { useCheckoutPrefill } from '@/lib/profile/use-checkout-prefill';
import { useAuth } from '@/lib/useAuth';
import { heroBalance, heroDues } from './hero-state';
import type { TopupSheetModel } from './TopupSheet';
import type { WalletHeroBalance, WalletHeroDues } from './WalletHero';

// Created once, like the dues page does: it is bound to the shop key.
const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '';
const checkout = createCheckout(RAZORPAY_KEY_ID);

/** Everything the wallet screen needs, so the screen itself only has to draw it. */
export interface WalletScreenModel {
  readonly hero: {
    readonly balance: WalletHeroBalance;
    readonly dues: WalletHeroDues;
    /** Reads the balance again after it could not be read. */
    readonly onRetry: () => void;
    /** Opens the top-up sheet. Does nothing until the balance is known. */
    readonly onAddMoney: () => void;
  };
  readonly topup: {
    readonly open: boolean;
    readonly onClose: () => void;
    readonly balancePaise: number;
    readonly balanceKnown: boolean;
    readonly model: TopupSheetModel;
  };
  /** The confirming dialog: null while it is not on screen. */
  readonly verify: TopupVerify;
  readonly dismissVerify: () => void;
  readonly history: {
    readonly status: 'loading' | 'error' | 'ready';
    /** Ready, and there is truly nothing in the history (not merely nothing that matches a filter). */
    readonly isEmpty: boolean;
    readonly isFetchingNextPage: boolean;
    readonly loadMoreFailed: boolean;
    /** True while the marker at the end of the list should be watched. */
    readonly sentinelActive: boolean;
    readonly loadMore: () => void;
    readonly retry: () => void;
  };
  readonly filters: HistoryFiltersModel;
}

export function useWalletScreen(): WalletScreenModel {
  const { t } = useTranslation();
  const { token } = useAuth();
  const { show } = useAppDialog();
  const dayText = useDayText();
  const history = useUnifiedHistory();
  const walletQuery = useWalletBalance({ refreshMs: WALLET_BALANCE_REFRESH_MS });
  const duesQuery = useDuesHistory();
  const prefill = useCheckoutPrefill();

  const balance = heroBalance({ data: walletQuery.data, isError: walletQuery.isError });
  const balanceKnown = balance.status === 'ready';
  const balancePaise = balance.status === 'ready' ? balance.paise : 0;

  const onFailureDialog = useCallback((spec: PaymentDialogSpec) => show(paymentDialogOptions(spec, t)), [show, t]);
  const topup = useTopup({
    api,
    token: token ?? '',
    checkout,
    ...(prefill === undefined ? {} : { prefill }),
    balance: { known: balanceKnown, paise: balancePaise },
    onFailureDialog,
  });

  const [open, setOpen] = useState(false);
  // The sheet closes the moment a payment is confirmed (the confirming dialog takes over) and stays closed after.
  const confirming = topup.verify !== null;
  const [wasConfirming, setWasConfirming] = useState(false);
  if (confirming !== wasConfirming) {
    setWasConfirming(confirming);
    if (confirming) setOpen(false);
  }

  useEffect(() => {
    // Load the payment window's script ahead of time, so it opens straight away when asked.
    if (open && RAZORPAY_KEY_ID !== '') void prepareCheckout();
  }, [open]);

  const refetchBalance = walletQuery.refetch;
  const onRetry = useCallback((): void => {
    void refetchBalance();
  }, [refetchBalance]);
  const onAddMoney = useCallback((): void => {
    if (balanceKnown) setOpen(true);
  }, [balanceKnown]);
  const onClose = useCallback((): void => setOpen(false), []);

  const filters = useHistoryFilters(
    {
      items: history.items,
      hasNextPage: history.hasNextPage,
      isFetchingNextPage: history.isFetchingNextPage,
      loadMoreFailed: history.loadMoreFailed,
      loadMore: history.loadMore,
    },
    dayText,
  );

  const model: TopupSheetModel = {
    presetRupees: topup.presetRupees,
    inputText: topup.inputText,
    setPreset: topup.setPreset,
    setCustomText: topup.setCustomText,
    check: topup.check,
    submit: topup.submit,
    isRunning: topup.isRunning,
    checkoutOpen: topup.checkoutOpen,
  };

  return {
    hero: { balance, dues: heroDues(duesQuery.data), onRetry, onAddMoney },
    topup: { open, onClose, balancePaise, balanceKnown, model },
    verify: topup.verify,
    dismissVerify: topup.dismissVerify,
    history: {
      status: history.status,
      isEmpty: history.status === 'ready' && history.items.length === 0,
      isFetchingNextPage: history.isFetchingNextPage,
      loadMoreFailed: history.loadMoreFailed,
      sentinelActive: history.hasNextPage && !history.isFetchingNextPage && !history.loadMoreFailed,
      loadMore: history.loadMore,
      retry: history.retry,
    },
    filters,
  };
}
