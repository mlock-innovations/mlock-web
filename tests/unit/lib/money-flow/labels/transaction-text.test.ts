import { describe, expect, it } from 'vitest';
import { localizedKey, plainText } from '@/lib/i18n/localized-text';
import {
  paymentMethodText,
  transactionBlurb,
  transactionTitle,
} from '@/lib/money-flow/labels/transaction-text';

describe('transactionTitle', () => {
  it.each([
    ['credit_topup', null, 'wallet.tx.title.moneyAdded'],
    ['credit_refund', null, 'wallet.tx.title.refund'],
    ['credit_cashback', null, 'wallet.tx.title.cashback'],
    ['credit_admin', null, 'wallet.tx.title.adminCredit'],
    ['debit_admin', null, 'wallet.tx.title.adminDeduction'],
    ['debit_booking_due', null, 'wallet.tx.title.chargePaid'],
    ['debit_booking', 'overtime', 'wallet.tx.title.overtime'],
    ['debit_booking', 'door_open', 'wallet.tx.title.doorOpen'],
    ['debit_booking', null, 'wallet.tx.title.booking'],
    ['debit_booking', 'something_new', 'wallet.tx.title.booking'],
    ['a_brand_new_type', null, 'wallet.tx.title.other'],
  ])('%s with reference %s is titled by %s', (type, reference, key) => {
    expect(transactionTitle(type, reference)).toEqual(localizedKey(key));
  });

  it('only lets the reference change a booking debit, not other kinds of line', () => {
    expect(transactionTitle('credit_topup', 'overtime')).toEqual(localizedKey('wallet.tx.title.moneyAdded'));
  });
});

describe('transactionBlurb', () => {
  it('explains an overtime payment', () => {
    expect(transactionBlurb('debit_booking', 'overtime')).toEqual(localizedKey('wallet.tx.blurb.overtime'));
  });

  it('explains a door-left-open charge', () => {
    expect(transactionBlurb('debit_booking', 'door_open')).toEqual(localizedKey('wallet.tx.blurb.doorOpen'));
  });

  it('has nothing to add for an ordinary booking payment or for other kinds of line', () => {
    expect(transactionBlurb('debit_booking', null)).toBeNull();
    expect(transactionBlurb('credit_topup', 'overtime')).toBeNull();
  });
});

describe('paymentMethodText', () => {
  it.each([
    ['upi', 'wallet.tx.method.upi'],
    ['UPI', 'wallet.tx.method.upi'],
    ['card', 'wallet.tx.method.card'],
    ['netbanking', 'wallet.tx.method.netBanking'],
    ['wallet', 'wallet.tx.method.wallet'],
  ])('%s is named by %s', (method, key) => {
    expect(paymentMethodText(method)).toEqual(localizedKey(key));
  });

  it('shows the server\'s own word, capitalised, for a method it does not know', () => {
    expect(paymentMethodText('emi')).toEqual(plainText('Emi'));
    expect(paymentMethodText('pay later')).toEqual(plainText('Pay Later'));
  });

  it('is null when the method is not known at all', () => {
    expect(paymentMethodText(null)).toBeNull();
    expect(paymentMethodText('')).toBeNull();
  });
});
