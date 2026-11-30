import { describe, expect, it } from 'vitest';
import { joinedText, localizedKey, plainText } from '@/lib/i18n/localized-text';
import { describeHistoryItem } from '@/lib/money-flow/history/history-row';
import { chargeItem, razorpayItem, walletItem } from './fixtures';

const RAZORPAY = plainText('Razorpay');
const SUCCESS = localizedKey('wallet.tx.status.success');

describe('describeHistoryItem: wallet lines', () => {
  it('shows money added as money in, with the balance after it', () => {
    const item = walletItem({ type: 'credit_topup', amountPaise: 10000, balanceAfterPaise: 15000 });
    expect(describeHistoryItem(item)).toMatchObject({
      key: 'wallet-t1',
      title: localizedKey('wallet.tx.title.moneyAdded'),
      iconKey: 'add',
      subtitle: plainText('Wallet top-up'),
      badge: { kind: 'wallet', label: localizedKey('wallet.tx.method.wallet') },
      direction: 'in',
      amountPaise: 10000,
      trailing: { kind: 'balance', balancePaise: 15000 },
    });
  });

  it('shows a booking payment from the wallet as money out', () => {
    expect(describeHistoryItem(walletItem({ type: 'debit_booking' }))).toMatchObject({
      title: localizedKey('wallet.tx.title.booking'),
      iconKey: 'booking',
      direction: 'out',
    });
  });

  it('names overtime and door-open debits by their reference', () => {
    expect(describeHistoryItem(walletItem({ type: 'debit_booking', referenceType: 'overtime' }))).toMatchObject({
      title: localizedKey('wallet.tx.title.overtime'),
      iconKey: 'overtime',
    });
    expect(describeHistoryItem(walletItem({ type: 'debit_booking', referenceType: 'door_open' }))).toMatchObject({
      title: localizedKey('wallet.tx.title.doorOpen'),
      iconKey: 'door-open',
    });
  });

  it('shows a cashback as money in, which the phone app shows as money out by mistake', () => {
    expect(describeHistoryItem(walletItem({ type: 'credit_cashback' }))).toMatchObject({
      title: localizedKey('wallet.tx.title.cashback'),
      iconKey: 'cashback',
      direction: 'in',
    });
  });

  it('has no subtitle when there is no description', () => {
    expect(describeHistoryItem(walletItem({ description: null })).subtitle).toBeNull();
    expect(describeHistoryItem(walletItem({ description: '' })).subtitle).toBeNull();
  });

  it('shows an unknown kind as a plain transaction, money out', () => {
    expect(describeHistoryItem(walletItem({ type: 'brand_new' }))).toMatchObject({
      title: localizedKey('wallet.tx.title.other'),
      iconKey: 'other',
      direction: 'out',
    });
  });
});

describe('describeHistoryItem: bookings paid by card or UPI', () => {
  it('shows the short booking number and how it was paid', () => {
    expect(describeHistoryItem(razorpayItem())).toMatchObject({
      key: 'razorpay-r1',
      title: localizedKey('wallet.tx.title.booking'),
      iconKey: 'booking',
      subtitle: localizedKey('wallet.tx.bookingRef', { id: '34567890' }),
      badge: { kind: 'razorpay', label: joinedText([localizedKey('wallet.tx.method.upi'), RAZORPAY]) },
      direction: 'out',
      amountPaise: 4500,
      trailing: { kind: 'status', text: SUCCESS, failed: false },
    });
  });

  it('shows just Razorpay when the method is unknown', () => {
    expect(describeHistoryItem(razorpayItem({ paymentMethod: null })).badge.label).toEqual(joinedText([RAZORPAY]));
  });

  it('shows a failed payment as failed', () => {
    expect(describeHistoryItem(razorpayItem({ status: 'failed' })).trailing).toEqual({
      kind: 'status',
      text: localizedKey('wallet.tx.status.failed'),
      failed: true,
    });
  });

  it('shows a payment that was started but not finished as pending', () => {
    expect(describeHistoryItem(razorpayItem({ status: 'created' })).trailing).toEqual({
      kind: 'status',
      text: localizedKey('wallet.tx.status.pending'),
      failed: false,
    });
  });

  it.each([
    ['authorized', 'wallet.tx.status.authorized'],
    ['refunded', 'wallet.tx.status.refunded'],
  ])('has words for a %s payment', (status, key) => {
    expect(describeHistoryItem(razorpayItem({ status })).trailing).toEqual({
      kind: 'status',
      text: localizedKey(key),
      failed: false,
    });
  });

  it('shows a status it does not know exactly as the server sent it', () => {
    expect(describeHistoryItem(razorpayItem({ status: 'brand_new' })).trailing).toEqual({
      kind: 'status',
      text: plainText('brand_new'),
      failed: false,
    });
  });

  it('has no subtitle when the booking is not known', () => {
    expect(describeHistoryItem(razorpayItem({ bookingId: '' })).subtitle).toBeNull();
  });
});

describe('describeHistoryItem: outstanding charges paid by card or UPI', () => {
  it('shows the reason and the invoice number', () => {
    expect(describeHistoryItem(chargeItem())).toMatchObject({
      key: 'charge-c1',
      title: localizedKey('wallet.tx.title.chargePaid'),
      iconKey: 'charge',
      subtitle: joinedText([localizedKey('dues.reason.overtime_shortfall'), plainText('INV-9')]),
      badge: { kind: 'razorpay', label: joinedText([RAZORPAY]) },
      direction: 'out',
      amountPaise: 2000,
      trailing: { kind: 'status', text: SUCCESS, failed: false },
    });
  });

  it('uses the general name for a reason it does not know', () => {
    expect(describeHistoryItem(chargeItem({ reason: 'brand_new' })).subtitle).toEqual(
      joinedText([localizedKey('dues.reason.other'), plainText('INV-9')]),
    );
  });
});

describe('describeHistoryItem: the time', () => {
  it('passes on the time exactly as it came, so the screen can write it in the person\'s language', () => {
    for (const item of [walletItem(), razorpayItem(), chargeItem()]) {
      expect(describeHistoryItem(item).createdAt).toBe(item.data.createdAt);
    }
  });
});
