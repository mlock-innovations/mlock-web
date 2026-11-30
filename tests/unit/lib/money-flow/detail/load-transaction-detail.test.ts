import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadTransactionDetail } from '@/lib/money-flow/detail/load-transaction-detail';
import { fetchPaymentDetail, fetchWalletTransactionDetail } from '@/lib/money-flow/detail/fetch-transaction-detail';
import { fetchDuesHistory } from '@/lib/money-flow/dues/fetch-dues-history';
import type { WalletTransactionDetail } from '@/lib/money-flow/detail/types';
import type { RazorpayPayment } from '@/lib/money-flow/history/types';
import type { Due, DuesHistory } from '@/lib/money-flow/dues/types';
import { fakeApi } from './../test-helpers';

vi.mock('@/lib/money-flow/detail/fetch-transaction-detail', () => ({
  fetchWalletTransactionDetail: vi.fn(),
  fetchPaymentDetail: vi.fn(),
}));
vi.mock('@/lib/money-flow/dues/fetch-dues-history', () => ({
  fetchDuesHistory: vi.fn(),
}));

const fetchWallet = vi.mocked(fetchWalletTransactionDetail);
const fetchPayment = vi.mocked(fetchPaymentDetail);
const fetchDues = vi.mocked(fetchDuesHistory);

const ID = '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b';
const TOKEN = 'token-1';

// The loader never looks inside these, it only hands them back, so plain stand-ins are enough.
const walletRow = { id: ID } as unknown as WalletTransactionDetail;
const paymentRow = { id: ID } as unknown as RazorpayPayment;

function duesHistoryWithPayment(paymentId: string): DuesHistory {
  const due: Due = {
    id: 'due-1',
    bookingId: 'booking-1',
    invoiceNumber: 'INV-1',
    totalDuePaise: 3000,
    amountPaidPaise: 3000,
    reason: 'overtime_shortfall',
    status: 'cleared',
    createdAt: '2026-11-08T09:00:00.000Z',
    clearedAt: '2026-11-08T10:00:00.000Z',
    payments: [
      {
        id: paymentId,
        amountPaise: 3000,
        paymentMethod: 'razorpay',
        razorpayPaymentId: 'pay_rzp_1',
        createdAt: '2026-11-08T10:00:00.000Z',
      },
    ],
  };
  return { dues: [due], pendingTotalPaise: 0, walletCharges: [] };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('loadTransactionDetail with a known source', () => {
  it('wallet: asks only the wallet endpoint and wraps the row', async () => {
    fetchWallet.mockResolvedValue(walletRow);
    const { api } = fakeApi();
    const result = await loadTransactionDetail(api, TOKEN, ID, 'wallet');
    expect(result).toEqual({ source: 'wallet', data: walletRow });
    expect(fetchWallet).toHaveBeenCalledWith(api, TOKEN, ID);
    expect(fetchPayment).not.toHaveBeenCalled();
    expect(fetchDues).not.toHaveBeenCalled();
  });

  it('wallet: answers null when the wallet endpoint finds nothing, without trying payments', async () => {
    fetchWallet.mockResolvedValue(null);
    const { api } = fakeApi();
    expect(await loadTransactionDetail(api, TOKEN, ID, 'wallet')).toBeNull();
    expect(fetchPayment).not.toHaveBeenCalled();
  });

  it('razorpay: asks only the payments endpoint and wraps the row', async () => {
    fetchPayment.mockResolvedValue(paymentRow);
    const { api } = fakeApi();
    const result = await loadTransactionDetail(api, TOKEN, ID, 'razorpay');
    expect(result).toEqual({ source: 'razorpay', data: paymentRow });
    expect(fetchPayment).toHaveBeenCalledWith(api, TOKEN, ID);
    expect(fetchWallet).not.toHaveBeenCalled();
    expect(fetchDues).not.toHaveBeenCalled();
  });

  it('razorpay: answers null when the payments endpoint finds nothing', async () => {
    fetchPayment.mockResolvedValue(null);
    const { api } = fakeApi();
    expect(await loadTransactionDetail(api, TOKEN, ID, 'razorpay')).toBeNull();
    expect(fetchWallet).not.toHaveBeenCalled();
  });

  it('charge: loads the dues history and finds the payment inside it', async () => {
    fetchDues.mockResolvedValue(duesHistoryWithPayment(ID));
    const { api } = fakeApi();
    const result = await loadTransactionDetail(api, TOKEN, ID, 'charge');
    expect(result?.source).toBe('charge');
    expect(result?.data).toMatchObject({ id: ID, invoiceNumber: 'INV-1', reason: 'overtime_shortfall' });
    expect(fetchDues).toHaveBeenCalledWith(api, TOKEN);
    expect(fetchWallet).not.toHaveBeenCalled();
    expect(fetchPayment).not.toHaveBeenCalled();
  });

  it('charge: answers null when no charge holds that payment', async () => {
    fetchDues.mockResolvedValue(duesHistoryWithPayment('another-payment'));
    const { api } = fakeApi();
    expect(await loadTransactionDetail(api, TOKEN, ID, 'charge')).toBeNull();
  });
});

describe('loadTransactionDetail without a source', () => {
  it('takes the wallet row when there is one and does not ask payments', async () => {
    fetchWallet.mockResolvedValue(walletRow);
    const { api } = fakeApi();
    const result = await loadTransactionDetail(api, TOKEN, ID, null);
    expect(result).toEqual({ source: 'wallet', data: walletRow });
    expect(fetchPayment).not.toHaveBeenCalled();
  });

  it('falls back to payments when the wallet has no such row', async () => {
    fetchWallet.mockResolvedValue(null);
    fetchPayment.mockResolvedValue(paymentRow);
    const { api } = fakeApi();
    const result = await loadTransactionDetail(api, TOKEN, ID, null);
    expect(result).toEqual({ source: 'razorpay', data: paymentRow });
  });

  it('answers null when neither place has it', async () => {
    fetchWallet.mockResolvedValue(null);
    fetchPayment.mockResolvedValue(null);
    const { api } = fakeApi();
    expect(await loadTransactionDetail(api, TOKEN, ID, null)).toBeNull();
  });
});

describe('loadTransactionDetail when a request really fails', () => {
  it('passes the failure on instead of calling it "not found"', async () => {
    const failure = new Error('network down');
    fetchWallet.mockRejectedValue(failure);
    const { api } = fakeApi();
    await expect(loadTransactionDetail(api, TOKEN, ID, 'wallet')).rejects.toBe(failure);
  });

  it('does not fall back to payments after a wallet failure', async () => {
    fetchWallet.mockRejectedValue(new Error('server error'));
    fetchPayment.mockResolvedValue(paymentRow);
    const { api } = fakeApi();
    await expect(loadTransactionDetail(api, TOKEN, ID, null)).rejects.toThrow('server error');
    expect(fetchPayment).not.toHaveBeenCalled();
  });

  it('passes on a failure of the payments fallback', async () => {
    fetchWallet.mockResolvedValue(null);
    const failure = new Error('payments down');
    fetchPayment.mockRejectedValue(failure);
    const { api } = fakeApi();
    await expect(loadTransactionDetail(api, TOKEN, ID, null)).rejects.toBe(failure);
  });

  it('passes on a failure of the dues history for a charge', async () => {
    const failure = new Error('dues down');
    fetchDues.mockRejectedValue(failure);
    const { api } = fakeApi();
    await expect(loadTransactionDetail(api, TOKEN, ID, 'charge')).rejects.toBe(failure);
  });
});
