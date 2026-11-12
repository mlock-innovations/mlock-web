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
import { describe, expect, it } from 'vitest';
import { FILTER_ICONS, TRANSACTION_ICONS } from '@/components/wallet-screen/transaction-icons';

describe('TRANSACTION_ICONS', () => {
  it.each([
    ['add', IoAddCircleOutline],
    ['refund', IoReturnDownBackOutline],
    ['cashback', IoGiftOutline],
    ['admin-credit', IoShieldCheckmarkOutline],
    ['admin-debit', IoShieldOutline],
    ['charge', IoReceiptOutline],
    ['overtime', IoTimeOutline],
    ['door-open', IoLockOpenOutline],
    ['booking', IoLockClosedOutline],
    ['other', IoSwapHorizontalOutline],
  ] as const)('gives %s the same picture as the phone app', (key, icon) => {
    expect(icon).toBeTypeOf('function');
    expect(TRANSACTION_ICONS[key]).toBe(icon);
  });
});

describe('FILTER_ICONS', () => {
  it('uses the same pictures for the types, and the apps picture for "All types"', () => {
    expect(IoAppsOutline).toBeTypeOf('function');
    expect(FILTER_ICONS.apps).toBe(IoAppsOutline);
    expect(FILTER_ICONS.add).toBe(TRANSACTION_ICONS.add);
    expect(FILTER_ICONS.booking).toBe(TRANSACTION_ICONS.booking);
    expect(FILTER_ICONS.charge).toBe(TRANSACTION_ICONS.charge);
    expect(FILTER_ICONS.refund).toBe(TRANSACTION_ICONS.refund);
    expect(FILTER_ICONS['admin-debit']).toBe(TRANSACTION_ICONS['admin-debit']);
  });
});
