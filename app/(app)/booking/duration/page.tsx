'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IoAlertCircleOutline, IoInformationCircleOutline, IoLockClosed } from 'react-icons/io5';
import { CouponSection } from '@/components/booking-flow/duration/CouponSection';
import { DurationFooter } from '@/components/booking-flow/duration/DurationFooter';
import { DurationSection } from '@/components/booking-flow/duration/DurationSection';
import { DurationStateMessage } from '@/components/booking-flow/duration/DurationStateMessage';
import { LockerStrip } from '@/components/booking-flow/duration/LockerStrip';
import { OrderSummary } from '@/components/booking-flow/duration/OrderSummary';
import { PhoneRow } from '@/components/booking-flow/duration/PhoneRow';
import { FlowHeader } from '@/components/booking-flow/FlowHeader';
import { durationView } from '@/lib/booking-flow/duration/duration-view';
import { lockerLabel } from '@/lib/booking-flow/duration/locker-label';
import { sizeAccent } from '@/lib/booking-flow/duration/size-accent';
import { readHasPhone } from '@/lib/booking-flow/has-phone';
import { paymentHref } from '@/lib/booking-flow/payment-route';
import { readSelection } from '@/lib/booking-flow/selection';
import type { LockerSelection } from '@/lib/booking-flow/selection';
import { formatPaise } from '@/lib/money-flow/format-paise';
import {
  couponForBooking,
  couponState,
  couponToApply,
  normalizeCouponInput,
} from '@/lib/money-flow/pricing/coupon';
import {
  generateDurationOptions,
  latestEndLabel,
  maxBookableMinutes,
  parseOperatingHours,
} from '@/lib/money-flow/pricing/duration-options';
import type { DurationLimits } from '@/lib/money-flow/pricing/types';
import { useDurationLimits } from '@/lib/money-flow/pricing/use-duration-limits';
import { usePriceEstimate } from '@/lib/money-flow/pricing/use-price-estimate';
import type { StationDetail } from '@/lib/stations/types';
import { useStationDetail } from '@/lib/stations/use-station-detail';
import { useNow } from '@/lib/use-now';

const CLOCK_REFRESH_MS = 60_000;

interface DurationContentProps {
  selection: LockerSelection;
  hasPhone: boolean;
  station: StationDetail;
  limits: DurationLimits;
}

function DurationContent({ selection, hasPhone, station, limits }: DurationContentProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const nowMs = useNow(true, CLOCK_REFRESH_MS);
  const now = useMemo(() => new Date(nowMs), [nowMs]);

  // The lengths on offer: from the server's shortest booking up to the smaller of its longest booking and the
  // time left before the latest end time today (closing time minus the server's spare-time rule).
  const hours = useMemo(() => parseOperatingHours(station.operatingHours), [station.operatingHours]);
  const maxMinutes = maxBookableMinutes(hours, now);
  const latestEnd = latestEndLabel(hours, now);
  const options = useMemo(
    () => generateDurationOptions(limits.minMinutes, Math.min(maxMinutes, limits.maxMinutes)),
    [limits.minMinutes, limits.maxMinutes, maxMinutes],
  );

  const [chosen, setChosen] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | null>(null);

  const view = durationView(options, chosen, dragging);
  const price = usePriceEstimate({
    stationId: selection.stationId,
    lockerSize: selection.lockerSize,
    durationMinutes: view.selected,
    couponCode: appliedCode,
  });

  const estimate = price.data?.estimate;
  const rejection = price.data?.rejectedCoupon ?? null;
  const cState = couponState({ appliedCode, estimate, isFetching: price.isFetching });
  const accent = sizeAccent(selection.lockerSize);
  const label = lockerLabel(selection, t);

  // A refused coupon shows the server's words. A coupon the server answered without using, and without saying
  // why, still gets a plain note, so a person is never left wondering why no discount appeared.
  let couponError: string | null = null;
  if (cState === 'unconfirmed' && estimate !== undefined) {
    couponError = rejection !== null && rejection.code === appliedCode ? rejection.message : t('duration.couponNotApplied');
  }

  const canProceed = estimate !== undefined && view.selected !== null && !view.uncommitted && !price.isFetching;

  const commit = (minutes: number): void => {
    setChosen(minutes);
    setDragging(null);
  };

  const applyCoupon = (): void => {
    const code = couponToApply(couponInput);
    if (code === null) return;
    if (code === appliedCode) {
      void price.refetch();
      return;
    }
    setAppliedCode(code);
  };

  const proceed = (): void => {
    if (!canProceed || view.selected === null) return;
    router.push(
      paymentHref({
        selection,
        durationMinutes: view.selected,
        hasPhone,
        couponCode: couponForBooking(cState, appliedCode),
      }),
    );
  };

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">
        <FlowHeader title={t('stationDetail.proceedToDuration')} onBack={() => router.back()} />
        <LockerStrip lockerNumber={selection.lockerNumber} label={label} accent={accent} />
        <DurationSection
          options={options}
          view={view}
          latestEnd={latestEnd}
          minMinutes={limits.minMinutes}
          accent={accent}
          now={now}
          onMove={setDragging}
          onCommit={commit}
        />
        <PhoneRow hasPhone={hasPhone} />
        <CouponSection
          state={cState}
          appliedCode={appliedCode}
          input={couponInput}
          error={couponError}
          onInput={(text) => {
            setCouponInput(normalizeCouponInput(text));
            // Typing a new code after a refused one clears the refused one, so the plain price comes back.
            if (cState === 'unconfirmed') setAppliedCode(null);
          }}
          onApply={applyCoupon}
          onRemove={() => {
            setAppliedCode(null);
            setCouponInput('');
          }}
        />
        {view.selected !== null && (
          <OrderSummary
            status={estimate !== undefined ? { kind: 'ready', estimate } : price.isError ? { kind: 'error' } : { kind: 'loading' }}
            lockerLabel={label}
            minutes={view.selected}
            accent={accent}
            onRetry={() => {
              void price.refetch();
            }}
          />
        )}
        <div className="flex items-start gap-2 border-t border-slate-100 px-5 py-3.5">
          <IoInformationCircleOutline size={15} color="#94a3b8" aria-hidden="true" className="mt-px shrink-0" />
          <p className="flex-1 text-[11.5px] leading-[17px] text-slate-400">{t('duration.infoNote')}</p>
        </div>
        <DurationFooter
          amount={estimate !== undefined ? formatPaise(estimate.totalPaise) : null}
          minutes={view.selected}
          accent={accent}
          disabled={!canProceed}
          onProceed={proceed}
        />
      </div>
    </div>
  );
}

function DurationGate() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useSearchParams();
  const selection = readSelection((key) => params.get(key));
  const hasPhone = readHasPhone((key) => params.get(key));
  const stationQuery = useStationDetail(selection?.stationId ?? '');
  const limitsQuery = useDurationLimits(selection?.stationId ?? '', selection?.lockerSize ?? '');
  const goBack = (): void => router.back();

  if (selection === null || hasPhone === null) {
    return (
      <DurationStateMessage
        icon={IoAlertCircleOutline}
        iconColor="#94a3b8"
        text={t('duration.invalidLink')}
        onBack={goBack}
      />
    );
  }

  const station = stationQuery.data;
  const limits = limitsQuery.data;
  if (station === undefined || limits === undefined) {
    if (stationQuery.isError || limitsQuery.isError) {
      return (
        <DurationStateMessage
          icon={IoAlertCircleOutline}
          iconColor="#94a3b8"
          text={t('duration.loadError')}
          onRetry={() => {
            if (stationQuery.isError) void stationQuery.refetch();
            if (limitsQuery.isError) void limitsQuery.refetch();
          }}
          onBack={goBack}
        />
      );
    }
    return <DurationStateMessage icon={IoLockClosed} iconColor="#22c55e" text={t('common.loading')} loading onBack={goBack} />;
  }

  return (
    <DurationContent
      key={`${selection.lockerId}:${selection.lockerSize}`}
      selection={selection}
      hasPhone={hasPhone}
      station={station}
      limits={limits}
    />
  );
}

export default function DurationPage() {
  return (
    <Suspense fallback={<div className="min-h-full flex-1 bg-white" />}>
      <DurationGate />
    </Suspense>
  );
}
