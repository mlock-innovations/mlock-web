'use client';

import type { IconType } from 'react-icons';
import { useTranslation } from 'react-i18next';
import {
  IoAlertCircleOutline,
  IoArrowUndoOutline,
  IoLockClosedOutline,
  IoNotificationsOutline,
  IoWalletOutline,
} from 'react-icons/io5';
import type { DetailLocale } from '@/lib/bookings/detail-dates';
import { relativeTimeText, type Translate } from '@/lib/notifications/relative-text';
import { relativeTime } from '@/lib/notifications/relative-time';
import type { AppNotification } from '@/lib/notifications/types';
import { notificationVisual, type NotificationIconName } from '@/lib/notifications/visuals';

const ICONS: Readonly<Record<NotificationIconName, IconType>> = {
  booking: IoLockClosedOutline,
  charge: IoAlertCircleOutline,
  wallet: IoWalletOutline,
  refund: IoArrowUndoOutline,
  bell: IoNotificationsOutline,
};

interface NotificationRowProps {
  item: AppNotification;
  /** The moment "how long ago" is counted from. */
  now: Date;
  locale: DetailLocale;
  /** Called on every tap; the screen decides what a tap does (an unread notification becomes read). */
  onOpen: (item: AppNotification) => void;
}

/** One notification in the inbox: its icon, title, message and how long ago it arrived. */
export function NotificationRow({ item, now, locale, onOpen }: NotificationRowProps) {
  const { t } = useTranslation();
  const unread = item.readAt === null;
  const visual = notificationVisual(item.referenceType);
  const Icon = ICONS[visual.icon];
  const translate: Translate = (key, options) => t(key, options);
  const time = relativeTimeText(relativeTime(item.createdAt, now), translate, locale);

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={`relative flex w-full gap-3 px-5 py-3 text-left ${unread ? 'cursor-pointer bg-slate-50' : 'cursor-default bg-white'}`}
    >
      <span data-icon={visual.icon} className="flex size-9 shrink-0 items-center justify-center rounded-[10px]" style={{ backgroundColor: visual.bg }}>
        <Icon size={17} color={visual.color} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className={`truncate text-[13.5px] ${unread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>{item.title}</span>
          {unread && <span role="img" aria-label={t('notifications.unread')} className="size-[7px] shrink-0 rounded-full bg-[#16a34a]" />}
        </span>
        <span className="mt-0.5 line-clamp-2 block break-words text-[12.5px] leading-[18px] text-slate-500">{item.body}</span>
        {time !== '' && <span className="mt-1 block text-[11px] text-slate-400">{time}</span>}
      </span>
      <span aria-hidden="true" className="absolute right-5 bottom-0 left-[68px] h-px bg-slate-100" />
    </button>
  );
}
