import { describe, expect, it } from 'vitest';
import { findChargePayment } from '@/lib/money-flow/detail/find-charge-payment';
import type { Due, DuePayment, DuesHistory } from '@/lib/money-flow/dues/types';

function payment(overrides: Partial<DuePayment> = {}): DuePayment {
  return {
    id: 'pay-1',
    amountPaise: 3000,
    paymentMethod: 'razorpay',
    razorpayPaymentId: 'pay_rzp_1',
    createdAt: '2026-11-08T10:00:00.000Z',
    ...overrides,
  };
}

function due(overrides: Partial<Due> = {}): Due {
  return {
    id: 'due-1',
    bookingId: 'booking-1',
    invoiceNumber: 'INV-1',
    totalDuePaise: 3000,
    amountPaidPaise: 3000,
    reason: 'overtime_shortfall',
    status: 'cleared',
    createdAt: '2026-11-08T09:00:00.000Z',
    clearedAt: '2026-11-08T10:00:00.000Z',
    payments: [payment()],
    ...overrides,
  };
}

function history(dues: readonly Due[], walletChargeIds: readonly string[] = []): DuesHistory {
  return {
    dues,
    pendingTotalPaise: 0,
    walletCharges: walletChargeIds.map((id) => ({
      id,
      bookingId: 'booking-9',
      invoiceNumber: 'INV-9',
      amountPaise: 1000,
      referenceType: 'overtime' as const,
      createdAt: '2026-11-08T08:00:00.000Z',
    })),
  };
}

describe('findChargePayment', () => {
  it('finds the payment and adds the invoice number and reason of its charge', () => {
    const found = findChargePayment(history([due()]), 'pay-1');
    expect(found).toEqual({
      id: 'pay-1',
      amountPaise: 3000,
      paymentMethod: 'razorpay',
      razorpayPaymentId: 'pay_rzp_1',
      createdAt: '2026-11-08T10:00:00.000Z',
      invoiceNumber: 'INV-1',
      reason: 'overtime_shortfall',
    });
  });

  it('looks through every charge and takes the invoice and reason of the one that holds the payment', () => {
    const second = due({
      id: 'due-2',
      invoiceNumber: 'INV-2',
      reason: 'door_open_extra',
      payments: [payment({ id: 'pay-7', amountPaise: 1500 })],
    });
    const found = findChargePayment(history([due(), second]), 'pay-7');
    expect(found?.invoiceNumber).toBe('INV-2');
    expect(found?.reason).toBe('door_open_extra');
    expect(found?.amountPaise).toBe(1500);
  });

  it('finds a payment made from the wallet too, with its own method', () => {
    const walletDue = due({ payments: [payment({ id: 'pay-w', paymentMethod: 'wallet', razorpayPaymentId: null })] });
    expect(findChargePayment(history([walletDue]), 'pay-w')?.paymentMethod).toBe('wallet');
  });

  it('answers null when no payment has that id', () => {
    expect(findChargePayment(history([due()]), 'nope')).toBeNull();
    expect(findChargePayment(history([]), 'pay-1')).toBeNull();
    expect(findChargePayment(history([due({ payments: [] })]), 'pay-1')).toBeNull();
  });

  it('does not take a charge\'s own id for a payment id', () => {
    expect(findChargePayment(history([due()]), 'due-1')).toBeNull();
  });

  it('does not look in the wallet-paid charges, which are ledger rows with their own links', () => {
    expect(findChargePayment(history([], ['wc-1']), 'wc-1')).toBeNull();
  });

  it('does not match part of an id', () => {
    expect(findChargePayment(history([due()]), 'pay')).toBeNull();
    expect(findChargePayment(history([due()]), '')).toBeNull();
  });
});
