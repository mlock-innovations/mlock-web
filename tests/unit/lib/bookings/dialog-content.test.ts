import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import {
  checkedOutDialog,
  checkoutFailedDialog,
  overtimeNoticeDialog,
  unlockFailedDialog,
  unlockRequestFailedDialog,
} from '@/lib/bookings/dialog-content';
import type { DialogContent } from '@/lib/bookings/dialog-content';
import type { OvertimeReaction } from '@/lib/bookings/reactions';

function lookup(tree: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), tree);
}

const reaction = (changes: Partial<OvertimeReaction>): OvertimeReaction => ({
  closeSheet: false,
  refresh: false,
  notice: null,
  detail: null,
  connectionDropped: false,
  newAmountPaise: null,
  ...changes,
});

const keysOf = (content: DialogContent): string[] => [content.titleKey, ...(content.message.kind === 'key' ? [content.message.key] : [])];

describe('door and checkout dialogs', () => {
  it('says the booking is complete after checkout', () => {
    expect(checkedOutDialog()).toEqual({ titleKey: 'bookings.dialogs.checkedOutTitle', message: { kind: 'key', key: 'bookings.dialogs.checkedOutMsg' } });
  });

  it('says the station did not respond when it reports a failed unlock', () => {
    expect(unlockFailedDialog()).toEqual({ titleKey: 'bookings.dialogs.doorOpenFailedTitle', message: { kind: 'key', key: 'bookings.dialogs.doorOpenFailedMsg' } });
  });

  it('shows the server\'s own words when an unlock request fails, else a default, else the dropped-connection text', () => {
    expect(unlockRequestFailedDialog({ detail: 'Locker is offline', connectionDropped: false }).message).toEqual({ kind: 'text', text: 'Locker is offline' });
    expect(unlockRequestFailedDialog({ detail: null, connectionDropped: false }).message).toEqual({ kind: 'key', key: 'bookings.dialogs.doorOpenFailedDefault' });
    expect(unlockRequestFailedDialog({ detail: 'ignored', connectionDropped: true }).message).toEqual({ kind: 'key', key: 'bookings.dialogs.connectionDropped' });
  });

  it('does the same for a failed checkout', () => {
    expect(checkoutFailedDialog({ detail: 'Too early', connectionDropped: false })).toEqual({
      titleKey: 'bookings.dialogs.checkoutFailedTitle',
      message: { kind: 'text', text: 'Too early' },
    });
    expect(checkoutFailedDialog({ detail: null, connectionDropped: false }).message).toEqual({ kind: 'key', key: 'bookings.dialogs.checkoutFailedDefault' });
    expect(checkoutFailedDialog({ detail: null, connectionDropped: true }).message).toEqual({ kind: 'key', key: 'bookings.dialogs.connectionDropped' });
  });
});

describe('overtimeNoticeDialog', () => {
  it('has no dialog when there is no notice', () => {
    expect(overtimeNoticeDialog(reaction({}))).toBeNull();
  });

  it('maps each notice to its title and message', () => {
    expect(overtimeNoticeDialog(reaction({ notice: 'insufficient-balance' }))).toEqual({
      titleKey: 'bookings.dialogs.insufficientTitle',
      message: { kind: 'key', key: 'bookings.dialogs.insufficientMsg' },
    });
    expect(overtimeNoticeDialog(reaction({ notice: 'not-confirmed' }))).toEqual({
      titleKey: 'bookings.dialogs.notConfirmedTitle',
      message: { kind: 'key', key: 'bookings.dialogs.notConfirmedMsg' },
    });
    expect(overtimeNoticeDialog(reaction({ notice: 'checkout-delayed' }))).toEqual({
      titleKey: 'bookings.dialogs.checkoutDelayedTitle',
      message: { kind: 'key', key: 'bookings.dialogs.checkoutDelayedMsg' },
    });
  });

  it('shows the new amount, written as rupees, when the overtime amount changed', () => {
    expect(overtimeNoticeDialog(reaction({ notice: 'amount-changed', newAmountPaise: 1250 }))).toEqual({
      titleKey: 'bookings.dialogs.amountChangedTitle',
      message: { kind: 'key', key: 'bookings.dialogs.amountChangedMsg', params: { amount: '₹12.50' } },
    });
  });

  it('for a failed payment shows the card\'s or server\'s words, else a default, else the dropped-connection text', () => {
    expect(overtimeNoticeDialog(reaction({ notice: 'failed', detail: 'Card declined' }))).toEqual({
      titleKey: 'bookings.dialogs.paymentFailedTitle',
      message: { kind: 'text', text: 'Card declined' },
    });
    expect(overtimeNoticeDialog(reaction({ notice: 'failed' }))?.message).toEqual({ kind: 'key', key: 'bookings.dialogs.paymentFailedDefault' });
    expect(overtimeNoticeDialog(reaction({ notice: 'failed', connectionDropped: true }))?.message).toEqual({ kind: 'key', key: 'bookings.dialogs.connectionDropped' });
  });
});

describe('every text key a dialog can use exists in English and Hindi', () => {
  const all: DialogContent[] = [
    checkedOutDialog(),
    unlockFailedDialog(),
    unlockRequestFailedDialog({ detail: null, connectionDropped: false }),
    unlockRequestFailedDialog({ detail: null, connectionDropped: true }),
    checkoutFailedDialog({ detail: null, connectionDropped: false }),
    checkoutFailedDialog({ detail: null, connectionDropped: true }),
    ...(['insufficient-balance', 'not-confirmed', 'failed', 'checkout-delayed', 'amount-changed'] as const).flatMap((notice) => {
      const content = overtimeNoticeDialog(reaction({ notice, newAmountPaise: 100 }));
      return content === null ? [] : [content];
    }),
  ];

  it.each([['English', en], ['Hindi', hi]])('%s', (_name, tree) => {
    const missing = all.flatMap(keysOf).filter((key) => typeof lookup(tree, key) !== 'string' || lookup(tree, key) === '');
    expect(missing).toEqual([]);
  });
});
