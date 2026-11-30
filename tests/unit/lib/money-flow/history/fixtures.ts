import type { ChargePayment, HistoryItem, RazorpayPayment, WalletTransaction } from '@/lib/money-flow/history/types';

export function walletTx(overrides: Partial<WalletTransaction> = {}): WalletTransaction {
  return {
    id: 't1',
    type: 'credit_topup',
    amountPaise: 10000,
    balanceAfterPaise: 15000,
    description: 'Wallet top-up',
    referenceType: null,
    createdAt: '2026-11-02T10:00:00.000Z',
    ...overrides,
  };
}

export function razorpayPay(overrides: Partial<RazorpayPayment> = {}): RazorpayPayment {
  return {
    id: 'r1',
    bookingId: 'abcdef12-3456-7890-abcd-ef1234567890',
    amountPaise: 4500,
    status: 'captured',
    paymentMethod: 'upi',
    razorpayPaymentId: 'pay_1',
    capturedAt: '2026-11-02T10:00:00.000Z',
    createdAt: '2026-11-02T10:00:00.000Z',
    ...overrides,
  };
}

export function chargePay(overrides: Partial<ChargePayment> = {}): ChargePayment {
  return {
    id: 'c1',
    amountPaise: 2000,
    paymentMethod: 'razorpay',
    razorpayPaymentId: 'pay_c1',
    createdAt: '2026-11-02T10:00:00.000Z',
    invoiceNumber: 'INV-9',
    reason: 'overtime_shortfall',
    ...overrides,
  };
}

export const walletItem = (overrides: Partial<WalletTransaction> = {}): HistoryItem => {
  const data = walletTx(overrides);
  return { source: 'wallet', data, sortTime: new Date(data.createdAt).getTime() };
};
export const razorpayItem = (overrides: Partial<RazorpayPayment> = {}): HistoryItem => {
  const data = razorpayPay(overrides);
  return { source: 'razorpay', data, sortTime: new Date(data.createdAt).getTime() };
};
export const chargeItem = (overrides: Partial<ChargePayment> = {}): HistoryItem => {
  const data = chargePay(overrides);
  return { source: 'charge', data, sortTime: new Date(data.createdAt).getTime() };
};

export const rawTx = (overrides: Record<string, unknown> = {}) => ({
  id: 't1',
  type: 'credit_topup',
  amount_paise: 10000,
  balance_after_paise: 15000,
  description: 'Wallet top-up',
  reference_type: null,
  created_at: '2026-11-02T10:00:00.000Z',
  ...overrides,
});

export const rawPage = (txs: unknown[] = [rawTx()], extra: Record<string, unknown> = {}) => ({
  success: true,
  data: { transactions: txs, total: 1, page: 1, limit: 20, ...extra },
});

export const rawPayment = (overrides: Record<string, unknown> = {}) => ({
  id: 'r1',
  booking_id: 'b1',
  amount_paise: 4500,
  status: 'captured',
  payment_method: 'upi',
  razorpay_payment_id: 'pay_1',
  captured_at: '2026-11-02T10:00:00.000Z',
  created_at: '2026-11-02T10:00:00.000Z',
  ...overrides,
});
