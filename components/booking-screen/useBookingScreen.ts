'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppDialog } from '@/components/dialogs/AppDialog';
import { api } from '@/lib/api';
import { createCheckoutWatcher } from '@/lib/bookings/checkout-watcher';
import { checkedOutDialog, checkoutFailedDialog, overtimeNoticeDialog, unlockFailedDialog, unlockRequestFailedDialog } from '@/lib/bookings/dialog-content';
import type { DialogContent } from '@/lib/bookings/dialog-content';
import { doorButton } from '@/lib/bookings/door-button';
import type { DoorButton } from '@/lib/bookings/door-button';
import { bookingHeroFor } from '@/lib/bookings/hero-for-booking';
import { startOvertimeQuotePolling } from '@/lib/bookings/overtime-quote-poller';
import { bookingPollMs } from '@/lib/bookings/poll-interval';
import { ACTIVE_BOOKING_KEY, BOOKING_TIMELINE_PREFIX } from '@/lib/bookings/query-keys';
import { cardOvertimeReaction, checkoutReaction, walletOvertimeReaction } from '@/lib/bookings/reactions';
import type { OvertimeReaction } from '@/lib/bookings/reactions';
import { requestUnlock } from '@/lib/bookings/request-unlock';
import { lockerTitle } from '@/lib/bookings/display-text';
import { lockerSizeLabel, receiptTotals } from '@/lib/bookings/screen-facts';
import type { ReceiptTotals } from '@/lib/bookings/screen-facts';
import { createSingleFlight } from '@/lib/bookings/single-flight';
import type { ActiveBooking, BookingEvent } from '@/lib/bookings/types';
import { createUnlockWait } from '@/lib/bookings/unlock-wait';
import type { UnlockWait } from '@/lib/bookings/unlock-wait';
import { useActiveBooking } from '@/lib/bookings/use-active-booking';
import { useBookingTimeline } from '@/lib/bookings/use-booking-timeline';
import { useLockerDetail } from '@/lib/bookings/use-locker-detail';
import type { Hero } from '@/lib/money-flow/overtime/booking-clock';
import { fetchOvertimeQuote } from '@/lib/money-flow/overtime/fetch-overtime-quote';
import { payOvertimeWithRazorpay } from '@/lib/money-flow/overtime/pay-overtime-razorpay';
import { payOvertimeWithWallet } from '@/lib/money-flow/overtime/pay-overtime-wallet';
import { requestCheckout } from '@/lib/money-flow/overtime/request-checkout';
import { createCheckout, prepareCheckout } from '@/lib/payments/razorpay-checkout';
import { isUnlockFailure } from '@/lib/realtime/events';
import type { BookingRealtimeEvent } from '@/lib/realtime/events';
import type { RealtimeConnection } from '@/lib/realtime/booking-socket';
import { useBookingRealtime } from '@/lib/realtime/use-booking-realtime';
import { useStationDetail } from '@/lib/stations/use-station-detail';
import { requireToken } from '@/lib/require-token';
import { useNow } from '@/lib/use-now';
import { useAuth } from '@/lib/useAuth';

const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '';
const checkout = createCheckout(RAZORPAY_KEY_ID);

export type ScreenPhase = 'loading' | 'none' | 'active' | 'error';

export interface OvertimeSheetState {
  readonly open: boolean;
  readonly amountPaise: number;
  readonly processing: 'wallet' | 'card' | null;
  /** The card payment went through and we are waiting for the server to finish the checkout. */
  readonly confirming: boolean;
}

const OVERTIME_CLOSED: OvertimeSheetState = { open: false, amountPaise: 0, processing: null, confirming: false };

/** How often the open Pay Overtime sheet asks the server for the current amount. */
const OVERTIME_QUOTE_EVERY_MS = 10_000;

/** What the page needs. Everything here is derived from the server's answers; nothing is guessed. */
export interface BookingScreen {
  readonly phase: ScreenPhase;
  readonly booking: ActiveBooking | null;
  readonly hero: Hero | null;
  readonly button: DoorButton | null;
  readonly stationName: string;
  readonly stationAddressParts: { readonly addressLine1: string; readonly area: string; readonly city: string } | null;
  readonly stationPosition: { readonly lat: number; readonly lng: number } | null;
  readonly lockerTitle: string | null;
  readonly lockerSize: string | null;
  readonly events: readonly BookingEvent[];
  readonly receipt: ReceiptTotals | null;
  readonly isOpeningDoor: boolean;
  readonly isCheckingOut: boolean;
  readonly isRefreshing: boolean;
  readonly overtime: OvertimeSheetState;
  readonly openDoor: () => void;
  readonly checkOut: () => void;
  readonly refresh: () => void;
  readonly closeOvertime: () => void;
  readonly payOvertimeWallet: () => void;
  readonly payOvertimeCard: () => void;
}

export function useBookingScreen(): BookingScreen {
  const { t } = useTranslation();
  const { show } = useAppDialog();
  const queryClient = useQueryClient();
  const { token } = useAuth();

  const [connection, setConnection] = useState<RealtimeConnection>('connecting');
  const active = useActiveBooking(connection);
  const booking = active.data ?? null;
  const bookingId = booking?.id ?? '';

  const timeline = useBookingTimeline(bookingId, bookingPollMs(connection, true));
  const station = useStationDetail(booking?.stationId ?? '');
  const locker = useLockerDetail(booking?.lockerId ?? '');
  const now = useNow(booking !== null);

  const [isOpeningDoor, setIsOpeningDoor] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [overtime, setOvertime] = useState<OvertimeSheetState>(OVERTIME_CLOSED);

  // The latest values for callbacks that outlive a render (the station's report, the wait running out).
  const openingRef = useRef(false);
  const unlockWaitRef = useRef<UnlockWait | null>(null);
  const unmountedRef = useRef(false);
  const notifyRef = useRef<(content: DialogContent) => void>(() => undefined);
  useEffect(() => {
    notifyRef.current = (content) =>
      show({
        title: t(content.titleKey),
        message: content.message.kind === 'key' ? t(content.message.key, content.message.params) : content.message.text,
      });
  });

  const [unlockFlight] = useState(createSingleFlight);
  const [checkoutFlight] = useState(createSingleFlight);
  const [overtimeFlight] = useState(createSingleFlight);
  const [watcher] = useState(createCheckoutWatcher);

  const setOpening = useCallback((value: boolean): void => {
    openingRef.current = value;
    setIsOpeningDoor(value);
  }, []);

  const refresh = useCallback((): void => {
    void queryClient.invalidateQueries({ queryKey: ACTIVE_BOOKING_KEY });
    void queryClient.invalidateQueries({ queryKey: BOOKING_TIMELINE_PREFIX });
  }, [queryClient]);

  // The unlock wait lives as long as the screen. Created here, not during render, so a remount starts clean.
  useEffect(() => {
    unmountedRef.current = false;
    const wait = createUnlockWait(() => {
      setOpening(false);
      refresh();
    });
    unlockWaitRef.current = wait;
    return () => {
      unmountedRef.current = true;
      wait.dispose();
      unlockWaitRef.current = null;
    };
  }, [refresh, setOpening]);

  // The door showing open in the cache (from the live connection or a refresh) ends the "opening" state.
  useEffect(() => {
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.query.queryHash !== JSON.stringify(ACTIVE_BOOKING_KEY)) return;
      const data = event.query.state.data as ActiveBooking | null | undefined;
      if (data?.doorStatus === 'open' && openingRef.current) {
        unlockWaitRef.current?.finish();
        setOpening(false);
      }
    });
  }, [queryClient, setOpening]);

  // A booking that was closing and is now gone means the person has checked out.
  useEffect(() => {
    if (watcher.observe(active.data) === 'finished') notifyRef.current(checkedOutDialog());
  }, [active.data, watcher]);

  const onEvent = (event: BookingRealtimeEvent): void => {
    if (isUnlockFailure(event) && openingRef.current) {
      unlockWaitRef.current?.finish();
      setOpening(false);
      notifyRef.current(unlockFailedDialog());
    }
  };
  useBookingRealtime({ bookingId: booking?.id, token, onEvent, onConnectionChange: setConnection });

  const openDoor = (): void => {
    if (token === null || booking === null || openingRef.current) return;
    const id = booking.id;
    void unlockFlight.run(async () => {
      setOpening(true);
      const outcome = await requestUnlock(api, requireToken(token), id);
      if (outcome.kind === 'requested') {
        // The station answers over the live connection. If it already did, there is nothing left to wait for.
        if (openingRef.current) unlockWaitRef.current?.begin();
        return;
      }
      unlockWaitRef.current?.finish();
      setOpening(false);
      notifyRef.current(unlockRequestFailedDialog({ detail: outcome.failure.message, connectionDropped: outcome.failure.kind === 'connection-dropped' }));
      if (outcome.failure.outcomeUnknown) refresh();
    });
  };

  const applyOvertimeReaction = (reaction: OvertimeReaction): void => {
    if (reaction.newAmountPaise !== null) {
      const amountPaise = reaction.newAmountPaise;
      setOvertime((current) => ({ ...current, amountPaise }));
    }
    if (reaction.closeSheet) setOvertime(OVERTIME_CLOSED);
    if (reaction.refresh) refresh();
    const dialog = overtimeNoticeDialog(reaction);
    if (dialog !== null) notifyRef.current(dialog);
  };

  const checkOut = (): void => {
    if (token === null || booking === null) return;
    const id = booking.id;
    void checkoutFlight.run(async () => {
      setIsCheckingOut(true);
      try {
        const reaction = checkoutReaction(await requestCheckout(api, requireToken(token), id));
        if (reaction.kind === 'refresh') refresh();
        else if (reaction.kind === 'ask-overtime') setOvertime({ ...OVERTIME_CLOSED, open: true, amountPaise: reaction.amountPaise });
        else {
          notifyRef.current(checkoutFailedDialog({ detail: reaction.detail, connectionDropped: reaction.connectionDropped }));
          if (reaction.refresh) refresh();
        }
      } finally {
        setIsCheckingOut(false);
      }
    });
  };

  const payOvertimeWallet = (): void => {
    if (token === null || booking === null || !overtime.open) return;
    const id = booking.id;
    const shownAmountPaise = overtime.amountPaise;
    void overtimeFlight.run(async () => {
      setOvertime((current) => ({ ...current, processing: 'wallet' }));
      try {
        applyOvertimeReaction(walletOvertimeReaction(await payOvertimeWithWallet(api, requireToken(token), id, shownAmountPaise)));
      } finally {
        setOvertime((current) => ({ ...current, processing: null }));
      }
    });
  };

  const payOvertimeCard = (): void => {
    if (token === null || booking === null || !overtime.open) return;
    const id = booking.id;
    const shownAmountPaise = overtime.amountPaise;
    void overtimeFlight.run(async () => {
      setOvertime((current) => ({ ...current, processing: 'card' }));
      try {
        const outcome = await payOvertimeWithRazorpay(
          {
            api,
            token: requireToken(token),
            checkout,
            onConfirming: () => setOvertime((current) => ({ ...current, confirming: true })),
            shouldStop: () => unmountedRef.current,
          },
          { bookingId: id, shownAmountPaise },
        );
        if (!unmountedRef.current) applyOvertimeReaction(cardOvertimeReaction(outcome));
      } finally {
        if (!unmountedRef.current) setOvertime((current) => ({ ...current, processing: null, confirming: false }));
      }
    });
  };

  // Load the payment window ahead of time so the first tap on "Pay now" is quick.
  const overtimeOpen = overtime.open;
  useEffect(() => {
    if (overtimeOpen && RAZORPAY_KEY_ID !== '') void prepareCheckout();
  }, [overtimeOpen]);

  // While the Pay Overtime sheet is open the overtime keeps growing, so keep the amount on it up to date.
  const overtimeRef = useRef(overtime);
  useEffect(() => {
    overtimeRef.current = overtime;
  });
  useEffect(() => {
    if (token === null || bookingId === '' || overtimeOpen === false) return undefined;
    const authToken = token;
    return startOvertimeQuotePolling({
      fetchQuote: () => fetchOvertimeQuote(api, authToken, bookingId),
      getShownAmountPaise: () => overtimeRef.current.amountPaise,
      isPaused: () => overtimeRef.current.processing !== null,
      onReaction: (reaction) => {
        if (reaction.kind === 'update') {
          const amountPaise = reaction.amountPaise;
          setOvertime((current) => (current.open ? { ...current, amountPaise } : current));
        } else {
          setOvertime(OVERTIME_CLOSED);
          refresh();
        }
      },
      intervalMs: OVERTIME_QUOTE_EVERY_MS,
    });
  }, [overtimeOpen, token, bookingId, refresh]);

  const phase: ScreenPhase = active.data === undefined ? (active.isError ? 'error' : 'loading') : booking === null ? 'none' : 'active';
  const events = timeline.data ?? [];
  const stationData = station.data;
  const lockerData = locker.data;

  return {
    phase,
    booking,
    hero: booking === null ? null : bookingHeroFor(booking, now),
    button: booking === null ? null : doorButton(booking),
    stationName: stationData?.name ?? '',
    stationAddressParts: stationData === undefined ? null : { addressLine1: stationData.addressLine1, area: stationData.area, city: stationData.city },
    stationPosition: stationData?.latitude != null && stationData.longitude != null ? { lat: stationData.latitude, lng: stationData.longitude } : null,
    lockerTitle: lockerTitle(lockerData),
    lockerSize: lockerData === undefined ? null : lockerSizeLabel(lockerData.size),
    events,
    receipt: booking === null ? null : receiptTotals(booking.finalAmountPaise, events),
    isOpeningDoor,
    isCheckingOut,
    isRefreshing: active.isFetching,
    overtime,
    openDoor,
    checkOut,
    refresh,
    closeOvertime: () => setOvertime((current) => (current.processing === null ? OVERTIME_CLOSED : current)),
    payOvertimeWallet,
    payOvertimeCard,
  };
}
