'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IoCloudOfflineOutline, IoFunnelOutline, IoNotificationsOffOutline } from 'react-icons/io5';
import { detailLocale } from '@/lib/bookings/detail-dates';
import { useDayText } from '@/lib/dates/use-day-text';
import { PageHeader } from '@/components/layout/PageHeader';
import { LoadMoreSentinel } from '@/components/lists/LoadMoreSentinel';
import { NotificationRow } from './NotificationRow';
import { NotificationsFilters } from './NotificationsFilters';
import { useNotificationsScreen } from './useNotificationsScreen';

function Spinner({ label, small = false }: { label: string; small?: boolean }) {
  const size = small ? 'size-6 border-2 border-slate-200 border-t-slate-400' : 'size-8 border-[3px] border-slate-200 border-t-slate-900';
  return <span role="status" aria-label={label} className={`inline-block animate-spin rounded-full ${size}`} />;
}

function RetryButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="cursor-pointer rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white">
      {label}
    </button>
  );
}

/** The inbox: every notification, newest first, with filters and "Mark all read". */
export function NotificationsScreen() {
  const { t, i18n } = useTranslation();
  const dayText = useDayText();
  const screen = useNotificationsScreen(dayText);
  const locale = detailLocale(i18n.language);
  const now = new Date();
  const itemCount = screen.rows.filter((row) => row.kind === 'item').length;

  let content: ReactNode;
  if (screen.status === 'loading') {
    content = (
      <div className="flex flex-1 items-center justify-center">
        <Spinner label={t('common.loading')} />
      </div>
    );
  } else if (screen.status === 'error') {
    content = (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 pt-20">
        <IoCloudOfflineOutline size={40} color="#94a3b8" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-slate-400">{t('notifications.loadError')}</p>
        <RetryButton label={t('common.retry')} onClick={screen.retry} />
      </div>
    );
  } else if (screen.rows.length === 0) {
    content = (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 pt-20">
        {screen.emptyState === 'searching' && <Spinner label={t('common.loading')} small />}
        {screen.emptyState === 'no-match' && (
          <>
            <IoFunnelOutline size={36} color="#cbd5e1" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-slate-400">{t('notifications.noMatch')}</p>
            <button type="button" onClick={screen.clearFilters} className="cursor-pointer text-[13px] font-semibold text-blue-600">
              {t('notifications.clearFilters')}
            </button>
          </>
        )}
        {screen.emptyState === 'load-failed' && (
          <>
            <p className="text-sm font-semibold text-slate-400">{t('notifications.loadMoreFailed')}</p>
            <RetryButton label={t('common.retry')} onClick={screen.loadMore} />
          </>
        )}
        {screen.emptyState === 'empty' && (
          <>
            <IoNotificationsOffOutline size={40} color="#cbd5e1" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-slate-400">{t('notifications.empty')}</p>
          </>
        )}
      </div>
    );
  } else {
    content = (
      <div className="pb-8">
        {screen.rows.map((row) =>
          row.kind === 'header' ? (
            <h2 key={row.key} className="px-5 pt-3.5 pb-1.5 text-xs font-bold text-slate-400">
              {row.label}
            </h2>
          ) : (
            <NotificationRow key={row.key} item={row.item} now={now} locale={locale} onOpen={screen.openRow} />
          ),
        )}
        {screen.loadingMore && (
          <div className="flex justify-center py-4">
            <Spinner label={t('common.loading')} small />
          </div>
        )}
        {screen.loadMoreFailed && (
          <div className="flex flex-col items-center gap-2 py-4">
            <p className="text-sm font-semibold text-slate-400">{t('notifications.loadMoreFailed')}</p>
            <RetryButton label={t('common.retry')} onClick={screen.loadMore} />
          </div>
        )}
        <LoadMoreSentinel active={screen.hasMore && !screen.loadingMore && !screen.loadMoreFailed} onVisible={screen.loadMore} resetKey={itemCount} />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="sticky top-0 z-10">
        <PageHeader
          title={t('notifications.title')}
          action={
            screen.hasUnread ? (
              <button
                type="button"
                disabled={screen.markingAll}
                onClick={screen.markAllRead}
                className="cursor-pointer text-[12.5px] font-semibold text-blue-600 disabled:cursor-default disabled:opacity-50"
              >
                {t('notifications.markAllRead')}
              </button>
            ) : undefined
          }
        />
        <div className="mx-auto w-full max-w-[640px] bg-white">
          <NotificationsFilters filter={screen.filter} onUnreadOnlyChange={screen.setUnreadOnly} onTypeChange={screen.setType} />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col bg-white">
        {content}
      </div>
    </div>
  );
}
