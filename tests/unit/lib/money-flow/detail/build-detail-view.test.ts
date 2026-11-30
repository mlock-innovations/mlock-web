import { describe, expect, it } from 'vitest';
import { buildChargeView } from '@/lib/money-flow/detail/build-charge-view';
import { buildDetailView } from '@/lib/money-flow/detail/build-detail-view';
import { buildRazorpayView } from '@/lib/money-flow/detail/build-razorpay-view';
import { buildWalletView } from '@/lib/money-flow/detail/build-wallet-view';
import type { WalletTransactionDetail } from '@/lib/money-flow/detail/types';
import type { ChargePayment, RazorpayPayment } from '@/lib/money-flow/history/types';

const walletRow: WalletTransactionDetail = {
  id: '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b',
  type: 'credit_topup',
  amountPaise: 5000,
  balanceAfterPaise: 12000,
  description: null,
  referenceType: null,
  createdAt: '2026-11-08T10:15:30.000Z',
  walletId: 'a1b2c3d4-0000-4000-8000-000000000000',
  referenceId: null,
};

const paymentRow: RazorpayPayment = {
  id: 'c4d5e6f7-1111-4222-8333-444455556666',
  bookingId: 'b0b1b2b3-aaaa-4bbb-8ccc-ddddeeeeffff',
  amountPaise: 3000,
  status: 'captured',
  paymentMethod: 'upi',
  razorpayPaymentId: 'pay_Abc123',
  capturedAt: '2026-11-08T10:16:00.000Z',
  createdAt: '2026-11-08T10:15:30.000Z',
};

const chargeRow: ChargePayment = {
  id: 'pay-1',
  amountPaise: 3000,
  paymentMethod: 'razorpay',
  razorpayPaymentId: 'pay_Abc123',
  createdAt: '2026-11-08T10:15:30.000Z',
  invoiceNumber: 'INV-2026-0042',
  reason: 'overtime_shortfall',
};

describe('buildDetailView', () => {
  it('draws a wallet line with the wallet builder', () => {
    expect(buildDetailView({ source: 'wallet', data: walletRow })).toEqual(buildWalletView(walletRow));
  });

  it('draws a card or UPI payment with the Razorpay builder', () => {
    expect(buildDetailView({ source: 'razorpay', data: paymentRow })).toEqual(buildRazorpayView(paymentRow));
  });

  it('draws a paid outstanding charge with the charge builder', () => {
    expect(buildDetailView({ source: 'charge', data: chargeRow })).toEqual(buildChargeView(chargeRow));
  });

  it('gives each kind its own first section, so the three are not mixed up', () => {
    const titles = [
      buildDetailView({ source: 'wallet', data: walletRow }),
      buildDetailView({ source: 'razorpay', data: paymentRow }),
      buildDetailView({ source: 'charge', data: chargeRow }),
    ].map((view) => view.sections[0]?.title);
    expect(new Set(titles.map((title) => JSON.stringify(title))).size).toBe(3);
  });
});
