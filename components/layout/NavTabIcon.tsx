'use client';

import { useTranslation } from 'react-i18next';
import { unreadBadgeText } from '@/lib/notifications/badge';
import { useUnreadCount } from '@/lib/notifications/use-unread-count';
import type { NavItem } from './nav-config';

interface NavTabIconProps {
  item: NavItem;
  /** True when this is the tab the person is on. */
  active: boolean;
  size: number;
  className?: string;
}

// Only the Alerts tab reads the unread count, so the other tabs never touch the notification query.
function AlertsIcon({ item, active, size, className }: NavTabIconProps) {
  const { t } = useTranslation();
  const { data } = useUnreadCount();
  const badge = unreadBadgeText(data);
  // Like the phone app, the bell is filled while something is unread, and (like every tab) while it is current.
  const Icon = active || badge !== null ? item.iconActive : item.icon;

  return (
    <span className="relative inline-flex">
      <Icon size={size} aria-hidden="true" className={className} />
      {badge !== null && (
        <span
          role="img"
          aria-label={t('notifications.unreadCount', { n: data })}
          className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#dc2626] px-[3px] text-[9px] leading-none font-extrabold text-white"
        >
          {badge}
        </span>
      )}
    </span>
  );
}

/** The icon of one tab, in the phone tab bar and in the sidebar. The Alerts tab also carries the unread badge. */
export function NavTabIcon(props: NavTabIconProps) {
  const { item, active, size, className } = props;
  if (item.showsUnreadBadge) return <AlertsIcon {...props} />;
  const Icon = active ? item.iconActive : item.icon;
  return <Icon size={size} aria-hidden="true" className={className} />;
}
