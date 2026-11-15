'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { buildHistoryRows } from '@/lib/bookings/history-rows';
import { useBookingHistory } from '@/lib/bookings/use-booking-history';
import { useDayText } from '@/lib/dates/use-day-text';
import { HistoryRow } from './HistoryRow';

/** Start loading the next ten bookings while this much of the list is still below the screen (the phone app uses 30%). */
const LOAD_AHEAD_PX = 300;

function Spinner() {
  return <div className="size-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-500" aria-hidden="true" />;
}

function RetryButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" onClick={onClick} className="mt-3 cursor-pointer text-sm font-semibold text-blue-600">
      {t('common.retry')}
    </button>
  );
}

/** The past bookings under "Past Bookings": grouped by day, and the next ten load by themselves as you scroll down. */
export function BookingHistoryList() {
  const { t } = useTranslation();
  const { data, isPending, isError, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, refetch } =
    useBookingHistory();
  const dayText = useDayText();
  const rows = useMemo(
    () => buildHistoryRows(data?.pages ?? [], { hideInProgress: false, dayText }),
    [data, dayText],
  );
  const sentinel = useRef<HTMLDivElement>(null);
  const canLoadMore = hasNextPage && !isFetchingNextPage && !isFetchNextPageError;

  useEffect(() => {
    const node = sentinel.current;
    if (node === null || !canLoadMore) return undefined;
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage();
      },
      // The whole page scrolls, so the browser window is what the next ten are measured against.
      { rootMargin: `0px 0px ${LOAD_AHEAD_PX}px 0px` },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, [canLoadMore, fetchNextPage]);

  if (isPending) {
    return (
      <div className="flex justify-center py-8" role="status" aria-label={t('common.loading')}>
        <Spinner />
      </div>
    );
  }

  if (isError && data === undefined) {
    return (
      <div className="flex flex-col items-center pt-8 text-center">
        <p className="text-[13px] text-slate-400" role="alert">
          {t('errorState.genericMessage')}
        </p>
        <RetryButton onClick={() => void refetch()} />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex justify-center pt-8">
        <p className="text-[13px] text-slate-400">{t('bookings.noPast')}</p>
      </div>
    );
  }

  return (
    <div className="pb-8">
      {rows.map((row, index) => {
        if (row.kind === 'header') {
          return (
            <h3 key={row.key} className="pb-1 pt-[18px] text-xs font-bold text-slate-400">
              {row.label}
            </h3>
          );
        }
        return <HistoryRow key={row.key} booking={row.booking} separated={rows[index - 1]?.kind === 'booking'} />;
      })}
      <div ref={sentinel} aria-hidden="true" />
      {isFetchingNextPage && (
        <div className="flex justify-center py-4" role="status" aria-label={t('common.loading')}>
          <Spinner />
        </div>
      )}
      {isFetchNextPageError && (
        <div className="flex flex-col items-center py-4 text-center">
          <p className="text-[13px] text-slate-400" role="alert">
            {t('errorState.genericMessage')}
          </p>
          <RetryButton onClick={() => void fetchNextPage()} />
        </div>
      )}
    </div>
  );
}
