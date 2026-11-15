import type { IconType } from 'react-icons';
import {
  IoAddCircleOutline,
  IoAppsOutline,
  IoGiftOutline,
  IoLockClosedOutline,
  IoLockOpenOutline,
  IoReceiptOutline,
  IoReturnDownBackOutline,
  IoShieldCheckmarkOutline,
  IoShieldOutline,
  IoSwapHorizontalOutline,
  IoTimeOutline,
} from 'react-icons/io5';
import type { TransactionIconKey } from '@/lib/money-flow/labels/transaction-labels';

/**
 * The picture for each kind of payment, the same as the phone app. It shows WHAT the money was for, never how
 * it was paid, so the same kind of payment always looks the same.
 */
export const TRANSACTION_ICONS: Readonly<Record<TransactionIconKey, IconType>> = {
  add: IoAddCircleOutline,
  refund: IoReturnDownBackOutline,
  cashback: IoGiftOutline,
  'admin-credit': IoShieldCheckmarkOutline,
  'admin-debit': IoShieldOutline,
  charge: IoReceiptOutline,
  overtime: IoTimeOutline,
  'door-open': IoLockOpenOutline,
  booking: IoLockClosedOutline,
  other: IoSwapHorizontalOutline,
};

/** The pictures in the "filter by type" sheet: the same ones, plus one for "All types". */
export const FILTER_ICONS: Readonly<Record<TransactionIconKey | 'apps', IconType>> = {
  ...TRANSACTION_ICONS,
  apps: IoAppsOutline,
};
