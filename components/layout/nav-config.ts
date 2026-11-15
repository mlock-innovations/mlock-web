import type { IconType } from 'react-icons';
import {
  IoMap,
  IoMapOutline,
  IoNotifications,
  IoNotificationsOutline,
  IoPerson,
  IoPersonOutline,
  IoReceipt,
  IoReceiptOutline,
  IoWallet,
  IoWalletOutline,
} from 'react-icons/io5';

export type NavLabelKey = 'home' | 'bookings' | 'wallet' | 'alerts' | 'profile';

export interface NavItem {
  href: string;
  /** Looked up as tabs.<labelKey> in the dictionary. */
  labelKey: NavLabelKey;
  icon: IconType;
  /** The filled version of the icon, shown for the current tab (like the phone app). */
  iconActive: IconType;
  /** The tab counts as current on these pages and on every page below them. */
  activePrefixes: readonly string[];
  /** Draws the red unread-count badge on the icon (the Alerts tab). */
  showsUnreadBadge?: boolean;
}

// One list for the phone tab bar and the wide-screen sidebar, so they can never disagree.
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/dashboard', labelKey: 'home', icon: IoMapOutline, iconActive: IoMap, activePrefixes: ['/dashboard', '/station'] },
  { href: '/bookings', labelKey: 'bookings', icon: IoReceiptOutline, iconActive: IoReceipt, activePrefixes: ['/bookings'] },
  { href: '/wallet', labelKey: 'wallet', icon: IoWalletOutline, iconActive: IoWallet, activePrefixes: ['/wallet'] },
  { href: '/notifications', labelKey: 'alerts', icon: IoNotificationsOutline, iconActive: IoNotifications, activePrefixes: ['/notifications'], showsUnreadBadge: true },
  // Like the phone app, Saved stations and Outstanding charges are reached from Profile, so Profile stays current there.
  { href: '/profile', labelKey: 'profile', icon: IoPersonOutline, iconActive: IoPerson, activePrefixes: ['/profile', '/saved', '/outstanding-charges'] },
];
