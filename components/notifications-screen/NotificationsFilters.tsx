'use client';

import { useState } from 'react';
import type { IconType } from 'react-icons';
import { useTranslation } from 'react-i18next';
import { IoAlertCircleOutline, IoAppsOutline, IoCheckmark, IoChevronDown, IoLockClosedOutline, IoWalletOutline } from 'react-icons/io5';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { NOTIFICATION_TYPE_FILTERS, type NotificationFilter, type NotificationTypeFilter } from '@/lib/notifications/filters';

const TYPE_ICONS: Readonly<Record<NotificationTypeFilter, IconType>> = {
  all: IoAppsOutline,
  booking: IoLockClosedOutline,
  wallet: IoWalletOutline,
  charges: IoAlertCircleOutline,
};

interface NotificationsFiltersProps {
  filter: NotificationFilter;
  onUnreadOnlyChange: (unreadOnly: boolean) => void;
  onTypeChange: (type: NotificationTypeFilter) => void;
}

function Chip({ label, pressed, onClick }: { label: string; pressed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`cursor-pointer rounded-[18px] border px-3.5 py-[7px] text-[12.5px] font-semibold ${
        pressed ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600'
      }`}
    >
      {label}
    </button>
  );
}

/** The All / Unread chips, and the button that opens the "filter by type" sheet. */
export function NotificationsFilters({ filter, onUnreadOnlyChange, onTypeChange }: NotificationsFiltersProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const active = NOTIFICATION_TYPE_FILTERS.find((option) => option.key === filter.type) ?? NOTIFICATION_TYPE_FILTERS[0];
  const typeChosen = filter.type !== 'all';

  return (
    <>
      <div className="flex items-center gap-2 px-5 pt-1.5 pb-2.5">
        <Chip label={t('notifications.all')} pressed={!filter.unreadOnly} onClick={() => onUnreadOnlyChange(false)} />
        <Chip label={t('notifications.unread')} pressed={filter.unreadOnly} onClick={() => onUnreadOnlyChange(true)} />
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className={`ml-auto flex max-w-[170px] cursor-pointer items-center gap-1 py-1.5 text-[12.5px] font-semibold ${typeChosen ? 'text-slate-900' : 'text-slate-500'}`}
        >
          <span className="truncate">{t(active?.labelKey ?? 'notifications.filter.all')}</span>
          <IoChevronDown size={14} aria-hidden="true" className="shrink-0" />
        </button>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" showCloseButton={false} aria-describedby={undefined} className="rounded-t-[22px] border-0 bg-white">
          <div className="mx-auto w-full max-w-[480px] px-5 pb-9">
            <div className="mx-auto mt-2.5 mb-4 h-1 w-9 rounded-sm bg-slate-200" />
            <SheetTitle className="mb-1.5 text-[15px] font-bold text-slate-900">{t('notifications.filterTitle')}</SheetTitle>
            <div role="radiogroup" aria-label={t('notifications.filterTitle')}>
              {NOTIFICATION_TYPE_FILTERS.map((option) => {
                const selected = option.key === filter.type;
                const Icon = TYPE_ICONS[option.key];
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      onTypeChange(option.key);
                      setOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 py-[13px] text-left"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-slate-100">
                      <Icon size={16} color="#475569" aria-hidden="true" />
                    </span>
                    <span className={`flex-1 text-[13.5px] ${selected ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>{t(option.labelKey)}</span>
                    {selected && <IoCheckmark size={18} color="#16a34a" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
