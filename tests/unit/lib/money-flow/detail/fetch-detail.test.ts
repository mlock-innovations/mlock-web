import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { ERROR_CODES } from '@/lib/errors';
import { fetchPaymentDetail, fetchWalletTransactionDetail } from '@/lib/money-flow/detail/fetch-transaction-detail';
import { fakeApi } from '../test-helpers';

const walletAnswer = {
  success: true,
  data: {
    transaction: {
      id: 'tx-1',
      wallet_id: 'wallet-1',
      type: 'credit_topup',
      amount_paise: 5000,
      balance_after_paise: 5000,
      reference_id: null,
      reference_type: null,
      description: 'Wallet top-up',
      created_at: '2026-11-08T10:00:00.000Z',
    },
  },
};

const paymentAnswer = {
  success: true,
  data: {
    payment: {
      id: 'pay-1',
      booking_id: 'booking-1',
      amount_paise: 6000,
      status: 'captured',
      payment_method: 'upi',
      razorpay_payment_id: 'pay_abc123',
      captured_at: '2026-11-08T10:05:00.000Z',
      created_at: '2026-11-08T10:00:00.000Z',
    },
  },
};

function notFound(code: string): ApiError {
  return new ApiError(404, 'We could not find this.', undefined, { code });
}

describe('fetchWalletTransactionDetail', () => {
  it('asks for that one transaction with the login token and reads it', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(walletAnswer);
    await expect(fetchWalletTransactionDetail(api, 'tok', 'tx-1')).resolves.toMatchObject({
      id: 'tx-1',
      walletId: 'wallet-1',
      amountPaise: 5000,
    });
    expect(get).toHaveBeenCalledWith('/api/v1/wallet/transactions/tx-1', 'tok');
  });

  it('writes the id safely into the address', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(walletAnswer);
    await fetchWalletTransactionDetail(api, 'tok', 'a/b?c=d');
    expect(get).toHaveBeenCalledWith('/api/v1/wallet/transactions/a%2Fb%3Fc%3Dd', 'tok');
  });

  it('answers null when the server says this transaction does not exist', async () => {
    const { api, get } = fakeApi();
    get.mockRejectedValue(notFound('TRANSACTION_NOT_FOUND'));
    await expect(fetchWalletTransactionDetail(api, 'tok', 'tx-1')).resolves.toBeNull();
  });

  it('does not take any other 404 for "does not exist": a missing route, or the other endpoint\'s code', async () => {
    const { api, get } = fakeApi();
    const missingRoute = notFound(ERROR_CODES.UNKNOWN);
    get.mockRejectedValueOnce(missingRoute);
    await expect(fetchWalletTransactionDetail(api, 'tok', 'tx-1')).rejects.toBe(missingRoute);
    const wrongCode = notFound('PAYMENT_NOT_FOUND');
    get.mockRejectedValueOnce(wrongCode);
    await expect(fetchWalletTransactionDetail(api, 'tok', 'tx-1')).rejects.toBe(wrongCode);
  });

  it('lets every other failure through to the caller', async () => {
    const { api, get } = fakeApi();
    const offline = new ApiError(0, 'offline', undefined, { isNetwork: true });
    get.mockRejectedValueOnce(offline);
    await expect(fetchWalletTransactionDetail(api, 'tok', 'tx-1')).rejects.toBe(offline);
    const broken = new ApiError(500, 'broken', undefined, { code: 'INTERNAL_ERROR' });
    get.mockRejectedValueOnce(broken);
    await expect(fetchWalletTransactionDetail(api, 'tok', 'tx-1')).rejects.toBe(broken);
  });

  it('refuses an answer it cannot read', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: {} });
    await expect(fetchWalletTransactionDetail(api, 'tok', 'tx-1')).rejects.toBeInstanceOf(ApiError);
    get.mockResolvedValue(null);
    await expect(fetchWalletTransactionDetail(api, 'tok', 'tx-1')).rejects.toBeInstanceOf(ApiError);
  });
});

describe('fetchPaymentDetail', () => {
  it('asks for that one payment with the login token and reads it', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(paymentAnswer);
    await expect(fetchPaymentDetail(api, 'tok', 'pay-1')).resolves.toMatchObject({
      id: 'pay-1',
      bookingId: 'booking-1',
      amountPaise: 6000,
    });
    expect(get).toHaveBeenCalledWith('/api/v1/payments/pay-1', 'tok');
  });

  it('writes the id safely into the address', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(paymentAnswer);
    await fetchPaymentDetail(api, 'tok', 'a/b');
    expect(get).toHaveBeenCalledWith('/api/v1/payments/a%2Fb', 'tok');
  });

  it('answers null when the server says this payment does not exist', async () => {
    const { api, get } = fakeApi();
    get.mockRejectedValue(notFound('PAYMENT_NOT_FOUND'));
    await expect(fetchPaymentDetail(api, 'tok', 'pay-1')).resolves.toBeNull();
  });

  it('does not take any other 404 for "does not exist"', async () => {
    const { api, get } = fakeApi();
    const missingRoute = notFound(ERROR_CODES.UNKNOWN);
    get.mockRejectedValueOnce(missingRoute);
    await expect(fetchPaymentDetail(api, 'tok', 'pay-1')).rejects.toBe(missingRoute);
    const wrongCode = notFound('TRANSACTION_NOT_FOUND');
    get.mockRejectedValueOnce(wrongCode);
    await expect(fetchPaymentDetail(api, 'tok', 'pay-1')).rejects.toBe(wrongCode);
  });

  it('lets every other failure through, and refuses an answer it cannot read', async () => {
    const { api, get } = fakeApi();
    const offline = new ApiError(0, 'offline', undefined, { isNetwork: true });
    get.mockRejectedValueOnce(offline);
    await expect(fetchPaymentDetail(api, 'tok', 'pay-1')).rejects.toBe(offline);
    get.mockResolvedValue({ success: true, data: { payment: 'x' } });
    await expect(fetchPaymentDetail(api, 'tok', 'pay-1')).rejects.toBeInstanceOf(ApiError);
  });
});
