'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IoAlertCircleOutline, IoShieldCheckmarkOutline } from 'react-icons/io5';
import { PaymentFooter } from '@/components/booking-flow/payment/PaymentFooter';
import { MethodSection } from '@/components/booking-flow/payment/MethodSection';
import { PaymentStateMessage } from '@/components/booking-flow/payment/PaymentStateMessage';
import { PaymentSummary } from '@/components/booking-flow/payment/PaymentSummary';
import type { TotalStatus } from '@/components/booking-flow/payment/PaymentSummary';
import { PhoneBalanceNote } from '@/components/booking-flow/payment/PhoneBalanceNote';
import { FlowHeader } from '@/components/booking-flow/FlowHeader';
import { useAppDialog } from '@/components/dialogs/AppDialog';
import { confirmedHref } from '@/lib/booking-flow/confirmed-route';
import { lockerLabel } from '@/lib/booking-flow/duration/locker-label';
import { sizeAccent } from '@/lib/booking-flow/duration/size-accent';
import { bookingFailedNotice } from '@/lib/booking-flow/payment/booking-failed-notice';
import { attemptSignature, createAttemptKeeper } from '@/lib/booking-flow/payment/idempotency';
import { checkBeforePay, phoneNote, walletRow } from '@/lib/booking-flow/payment/payment-check';
import { isLockerTaken } from '@/lib/booking-flow/payment/locker-taken';
import { notPaidNotice } from '@/lib/booking-flow/payment/not-paid-notice';
import type { PayOutcome } from '@/lib/booking-flow/payment/pay-for-booking';
import { payForBooking } from '@/lib/booking-flow/payment/pay-for-booking';
import { readPaymentHandoff } from '@/lib/booking-flow/payment/read-handoff';
import type { PaymentHandoff } from '@/lib/booking-flow/payment-route';
import { api } from '@/lib/api';
import { formatPaise } from '@/lib/money-flow/format-paise';
import { refreshMoneyQueries } from '@/lib/money-flow/query-keys';
import { usePriceEstimate } from '@/lib/money-flow/pricing/use-price-estimate';
import type { PaymentMethod } from '@/lib/money-flow/types';
import { useWalletBalance } from '@/lib/money-flow/wallet/use-wallet-balance';
import { createCheckout, prepareCheckout } from '@/lib/payments/razorpay-checkout';
import { requireToken } from '@/lib/require-token';
import { settledData } from '@/lib/settled-data';
import { STATION_QUERY_KEYS } from '@/lib/stations/query-keys';
import { useAuth } from '@/lib/useAuth';

const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '';
const checkout = createCheckout(RAZORPAY_KEY_ID);

function PaymentContent({ handoff }: { handoff: PaymentHandoff }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { show } = useAppDialog();
  const queryClient = useQueryClient();
  const { token } = useAuth();
  const { selection, durationMinutes, hasPhone } = handoff;

  const [method, setMethod] = useState<PaymentMethod>('wallet');
  const [processing, setProcessing] = useState(false);
  // Set the instant Pay is tapped, before React shows the spinner, so two quick taps cannot both book.
  const submitLock = useRef(false);
  const attempts = useRef(createAttemptKeeper());
  const confirmedRef = useRef(false);

  const price = usePriceEstimate({
    stationId: selection.stationId,
    lockerSize: selection.lockerSize,
    durationMinutes,
    couponCode: handoff.couponCode,
  });
  const wallet = useWalletBalance();

  // The price is the server's, asked for now. It counts only when it has settled, not while a new one is coming.
  const estimate = price.isFetching ? undefined : price.data?.estimate;
  const amountPaise = estimate?.totalPaise ?? null;
  // Only a coupon the server just confirmed goes with the booking, so the price shown is the price paid.
  const couponForBooking = handoff.couponCode !== null && estimate?.couponCode === handoff.couponCode ? handoff.couponCode : null;
  const couponDropped = handoff.couponCode !== null && estimate !== undefined && couponForBooking === null;

  const balancePaise = settledData(wallet)?.balancePaise ?? null;
  const facts = { method, amountPaise: amountPaise ?? 0, hasPhone, balancePaise };
  const walletLine = walletRow({ loading: wallet.isFetching, balancePaise, amountPaise: amountPaise ?? 0 });
  const note = phoneNote(facts);
  const accent = sizeAccent(selection.lockerSize);
  const label = lockerLabel(selection, t);
  const lockerLine = selection.lockerNumber !== '' ? `${selection.lockerNumber} · ${label}` : label;
  const total: TotalStatus = amountPaise !== null ? { kind: 'ready', amountPaise } : price.isError && !price.isFetching ? { kind: 'error' } : { kind: 'loading' };

  // Load the card payment window ahead of time, so it opens at once after the booking is made.
  useEffect(() => {
    if (method === 'razorpay' && RAZORPAY_KEY_ID !== '') void prepareCheckout();
  }, [method]);

  const tell = (title: string, message: string): void => show({ title, message });

  // Stay locked afterwards: the page is about to be replaced, and a tap meanwhile must not book again.
  const goConfirmed = (bookingId: string): void => {
    if (confirmedRef.current) return;
    confirmedRef.current = true;
    submitLock.current = true;
    attempts.current.finish();
    void refreshMoneyQueries(queryClient);
    router.replace(confirmedHref(bookingId));
  };

  const reportOutcome = (outcome: Exclude<PayOutcome, { kind: 'confirmed' }>): void => {
    if (outcome.kind === 'booking-failed') {
      const { failure } = outcome;
      // Not knowing whether the booking was saved keeps the key, so the next tap repeats the same request.
      if (!failure.outcomeUnknown) attempts.current.finish();
      if (isLockerTaken(failure)) {
        // Someone else has this locker. The counts the station page drew are out of date, so they are read again.
        void queryClient.invalidateQueries({ queryKey: STATION_QUERY_KEYS.lockers(selection.stationId) });
        void queryClient.invalidateQueries({ queryKey: STATION_QUERY_KEYS.availability(selection.stationId) });
        show({
          title: t('payment.lockerTakenTitle'),
          message: t('payment.lockerTakenMsg'),
          buttons: [
            { text: t('payment.chooseAnotherLocker'), onPress: () => router.replace('/station/' + encodeURIComponent(selection.stationId)) },
          ],
        });
        return;
      }
      // No payment has been taken at this point, so this is never titled "Payment failed". "You have not been charged"
      // is only said when the server clearly refused (see bookingFailedNotice).
      const notice = bookingFailedNotice(failure);
      const parts = [notice.messageText ?? t(notice.messageKey ?? 'payment.bookingFailed')];
      if (notice.noteKey !== null) parts.push(t(notice.noteKey));
      tell(t(notice.titleKey), parts.join(' '));
      return;
    }
    // This attempt is over either way: the next press on Pay is a fresh attempt with a new booking.
    attempts.current.finish();
    if (outcome.kind === 'price-changed') {
      void price.refetch();
      tell(t('payment.priceChangedTitle'), outcome.released ? t('payment.priceChangedMsg', { amount: formatPaise(outcome.newAmountPaise) }) : t('payment.notReleased'));
    } else if (outcome.kind === 'no-order') {
      tell(t('payment.failed'), outcome.released ? t('payment.noOrderMsg') : t('payment.notReleased'));
    } else {
      // Not paid: the booking is cancelled (or, when that could not be confirmed, left for the server to free).
      // Pay starts again from scratch, with a new availability check.
      const notice = notPaidNotice(outcome);
      const parts = [t(notice.messageKey)];
      if (notice.reason !== null) parts.push(t('payment.notPaidReason', { reason: notice.reason }));
      tell(t('payment.notCompletedTitle'), parts.join(' '));
    }
  };

  const pay = async (amount: number): Promise<void> => {
    try {
      if (method === 'razorpay' && !(await prepareCheckout())) {
        tell(t('payment.failed'), t('payment.checkoutLoadFailed'));
        return;
      }
      const key = attempts.current.keyFor(
        attemptSignature({ lockerId: selection.lockerId, durationMinutes, method, couponCode: couponForBooking, hasPhone }),
      );
      const outcome = await payForBooking(
        { api, token: requireToken(token), checkout },
        {
          request: {
            lockerId: selection.lockerId,
            stationId: selection.stationId,
            durationMinutes,
            useWallet: method === 'wallet',
            couponCode: couponForBooking,
            phoneStored: hasPhone,
          },
          method,
          shownAmountPaise: amount,
          lockerName: label,
          idempotencyKey: key,
        },
      );
      if (outcome.kind === 'confirmed') {
        goConfirmed(outcome.bookingId);
        return;
      }
      reportOutcome(outcome);
    } catch {
      tell(t('payment.failed'), t('payment.bookingFailed'));
    }
    submitLock.current = false;
    setProcessing(false);
  };

  const onPay = (): void => {
    if (submitLock.current || amountPaise === null) return;
    const check = checkBeforePay(facts);
    // The balance is being read again right now (the spinner shows); that is not a failure to report.
    if (check.kind === 'balance-unknown' && wallet.isFetching) return;
    if (check.kind === 'balance-unknown') {
      show({
        title: t('payment.balanceCheckTitle'),
        message: method === 'wallet' ? t('payment.balanceCheckWallet') : t('payment.balanceCheckPhone'),
        buttons:
          method === 'wallet'
            ? [
                { text: t('payment.useCard'), onPress: () => setMethod('razorpay') },
                { text: t('payment.tryAgain'), onPress: () => void wallet.refetch() },
              ]
            : [{ text: t('payment.tryAgain'), onPress: () => void wallet.refetch() }],
      });
      return;
    }
    if (check.kind === 'wallet-short') {
      tell(t('payment.insufficientBalance'), t('payment.walletShort', { balance: formatPaise(check.balancePaise), amount: formatPaise(check.amountPaise) }));
      return;
    }
    if (check.kind === 'phone-short') {
      tell(
        t('payment.phoneShortTitle'),
        t(check.method === 'wallet' ? 'payment.phoneShortWallet' : 'payment.phoneShortCard', {
          required: formatPaise(check.requiredPaise),
          balance: formatPaise(check.balancePaise),
        }),
      );
      return;
    }
    if (method === 'razorpay' && RAZORPAY_KEY_ID === '') {
      tell(t('payment.failed'), t('payment.cardUnavailable'));
      return;
    }
    submitLock.current = true;
    setProcessing(true);
    void pay(amountPaise);
  };

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">
        <FlowHeader title={t('payment.title')} onBack={() => router.back()} />
        <PaymentSummary
          lockerLine={lockerLine}
          minutes={durationMinutes}
          total={total}
          accent={accent}
          onRetry={() => {
            void price.refetch();
          }}
        />
        {couponDropped && (
          <p className="px-5 pb-3 text-xs font-medium text-amber-600" role="status">
            {t('payment.couponGone', { code: handoff.couponCode ?? '' })}
          </p>
        )}

        <MethodSection
          method={method}
          locked={processing}
          wallet={walletLine}
          onSelect={(next) => {
            setMethod(next);
            if (next === 'wallet' && balancePaise === null && !wallet.isFetching) void wallet.refetch();
          }}
        />

        {note !== null && <PhoneBalanceNote note={note} />}

        <div className="flex items-center justify-center gap-1.5 px-5 py-[18px]">
          <IoShieldCheckmarkOutline size={14} color="#94a3b8" aria-hidden="true" />
          <p className="text-[11.5px] text-slate-400">{t('payment.processing')}</p>
        </div>

        <PaymentFooter amountPaise={amountPaise} processing={processing} onPay={onPay} />
      </div>
    </div>
  );
}

function PaymentGate() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useSearchParams();
  const handoff = readPaymentHandoff((key) => params.get(key));
  if (handoff === null) {
    return <PaymentStateMessage icon={IoAlertCircleOutline} iconColor="#94a3b8" text={t('payment.invalidLink')} onBack={() => router.back()} />;
  }
  return <PaymentContent key={`${handoff.selection.lockerId}:${handoff.durationMinutes}`} handoff={handoff} />;
}

export default function PaymentPage() {
  return (
    <Suspense fallback={<div className="min-h-full flex-1 bg-white" />}>
      <PaymentGate />
    </Suspense>
  );
}
