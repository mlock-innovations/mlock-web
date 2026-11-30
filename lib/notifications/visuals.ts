/** Which icon a notification shows. The screen turns the name into the actual icon. */
export type NotificationIconName = 'booking' | 'charge' | 'wallet' | 'refund' | 'bell';

export interface NotificationVisual {
  readonly icon: NotificationIconName;
  readonly color: string;
  readonly bg: string;
}

const NEUTRAL: NotificationVisual = { icon: 'bell', color: '#64748b', bg: '#f8fafc' };

// The same icons and colours as the phone app, so the list reads at a glance without opening each row.
const BY_TYPE: Readonly<Record<string, NotificationVisual>> = {
  booking: { icon: 'booking', color: '#16a34a', bg: '#f0fdf4' },
  booking_due: { icon: 'charge', color: '#dc2626', bg: '#fef2f2' },
  wallet_topup: { icon: 'wallet', color: '#2563eb', bg: '#eff6ff' },
  refund: { icon: 'refund', color: '#d97706', bg: '#fffbeb' },
};

/** The icon and colours for a notification's type. A type it does not know, or none, gets a neutral bell. */
export function notificationVisual(referenceType: string | null): NotificationVisual {
  if (referenceType === null) return NEUTRAL;
  return Object.hasOwn(BY_TYPE, referenceType) ? (BY_TYPE[referenceType] ?? NEUTRAL) : NEUTRAL;
}
