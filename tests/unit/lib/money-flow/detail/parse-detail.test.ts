import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { ERROR_CODES } from '@/lib/errors';
import { parsePaymentDetail } from '@/lib/money-flow/detail/parse-payment-detail';
import { parseWalletTransactionDetail } from '@/lib/money-flow/detail/parse-transaction-detail';

function failureOf(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return null;
}

function expectRefused(run: () => unknown): void {
  const error = failureOf(run);
  expect(error).toBeInstanceOf(ApiError);
  expect((error as ApiError).code).toBe(ERROR_CODES.INVALID_RESPONSE);
}

const walletRow = {
  id: 'tx-1',
  wallet_id: 'wallet-1',
  user_id: 'user-1',
  type: 'debit_booking',
  amount_paise: 6000,
  balance_after_paise: 14000,
  reference_id: 'booking-1',
  reference_type: 'overtime',
  description: 'Overtime for INV-1',
  created_at: '2026-11-08T10:00:00.000Z',
};

describe('parseWalletTransactionDetail', () => {
  it('reads every field of one wallet transaction into the web shape', () => {
    expect(parseWalletTransactionDetail({ transaction: walletRow })).toEqual({
      id: 'tx-1',
      walletId: 'wallet-1',
      type: 'debit_booking',
      amountPaise: 6000,
      balanceAfterPaise: 14000,
      referenceId: 'booking-1',
      referenceType: 'overtime',
      description: 'Overtime for INV-1',
      createdAt: '2026-11-08T10:00:00.000Z',
    });
  });

  it('keeps the optional fields empty when the server leaves them empty', () => {
    const detail = parseWalletTransactionDetail({
      transaction: { ...walletRow, reference_id: null, reference_type: null, description: null },
    });
    expect(detail.referenceId).toBeNull();
    expect(detail.referenceType).toBeNull();
    expect(detail.description).toBeNull();
  });

  it('keeps a kind of transaction it does not know, so a new kind never breaks the page', () => {
    expect(parseWalletTransactionDetail({ transaction: { ...walletRow, type: 'credit_something_new' } }).type).toBe(
      'credit_something_new',
    );
  });

  it('refuses an answer with no transaction in it', () => {
    expectRefused(() => parseWalletTransactionDetail({}));
    expectRefused(() => parseWalletTransactionDetail(null));
    expectRefused(() => parseWalletTransactionDetail('nope'));
    expectRefused(() => parseWalletTransactionDetail({ transaction: null }));
    expectRefused(() => parseWalletTransactionDetail({ transaction: [] }));
  });

  it('refuses a transaction with no id or no date', () => {
    expectRefused(() => parseWalletTransactionDetail({ transaction: { ...walletRow, id: '' } }));
    expectRefused(() => parseWalletTransactionDetail({ transaction: { ...walletRow, created_at: undefined } }));
  });

  it('refuses an amount or balance that is not a whole number of paise', () => {
    expectRefused(() => parseWalletTransactionDetail({ transaction: { ...walletRow, amount_paise: 10.5 } }));
    expectRefused(() => parseWalletTransactionDetail({ transaction: { ...walletRow, amount_paise: '6000' } }));
    expectRefused(() => parseWalletTransactionDetail({ transaction: { ...walletRow, amount_paise: -1 } }));
    expectRefused(() => parseWalletTransactionDetail({ transaction: { ...walletRow, balance_after_paise: null } }));
  });
});

const paymentRow = {
  id: 'pay-1',
  booking_id: 'booking-1',
  amount_paise: 6000,
  currency: 'INR',
  status: 'captured',
  payment_type: 'booking',
  payment_method: 'upi',
  razorpay_payment_id: 'pay_abc123',
  captured_at: '2026-11-08T10:05:00.000Z',
  created_at: '2026-11-08T10:00:00.000Z',
};

describe('parsePaymentDetail', () => {
  it('reads one booking payment into the web shape', () => {
    expect(parsePaymentDetail({ payment: paymentRow })).toEqual({
      id: 'pay-1',
      bookingId: 'booking-1',
      amountPaise: 6000,
      status: 'captured',
      paymentMethod: 'upi',
      razorpayPaymentId: 'pay_abc123',
      capturedAt: '2026-11-08T10:05:00.000Z',
      createdAt: '2026-11-08T10:00:00.000Z',
    });
  });

  it('keeps the empty fields of a payment that never completed', () => {
    const detail = parsePaymentDetail({
      payment: { ...paymentRow, status: 'failed', payment_method: null, razorpay_payment_id: null, captured_at: null },
    });
    expect(detail.status).toBe('failed');
    expect(detail.paymentMethod).toBeNull();
    expect(detail.razorpayPaymentId).toBeNull();
    expect(detail.capturedAt).toBeNull();
  });

  it('refuses an answer with no payment in it', () => {
    expectRefused(() => parsePaymentDetail({}));
    expectRefused(() => parsePaymentDetail(undefined));
    expectRefused(() => parsePaymentDetail({ payment: 'x' }));
  });

  it('refuses a payment with no id, no date, or an amount that is not whole paise', () => {
    expectRefused(() => parsePaymentDetail({ payment: { ...paymentRow, id: '' } }));
    expectRefused(() => parsePaymentDetail({ payment: { ...paymentRow, created_at: null } }));
    expectRefused(() => parsePaymentDetail({ payment: { ...paymentRow, amount_paise: 59.99 } }));
  });
});
