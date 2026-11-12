import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { textKeys } from '@/lib/i18n/localized-text';
import type { LocalizedText } from '@/lib/i18n/localized-text';
import { buildDetailView } from '@/lib/money-flow/detail/build-detail-view';
import type { TransactionDetail, WalletTransactionDetail } from '@/lib/money-flow/detail/types';
import type { DetailView } from '@/lib/money-flow/detail/view-types';
import type { ChargePayment, RazorpayPayment } from '@/lib/money-flow/history/types';

const WALLET_TYPES = [
  'credit_topup',
  'credit_refund',
  'credit_cashback',
  'credit_admin',
  'debit_admin',
  'debit_booking',
  'debit_booking_due',
  'something_new',
] as const;
const REFERENCE_TYPES = [null, 'overtime', 'door_open'] as const;
const STATUSES = ['captured', 'failed', 'created', 'authorized', 'refunded', 'something_new'] as const;
const METHODS = ['upi', 'card', 'netbanking', 'wallet', null] as const;
const REASONS = ['overtime_shortfall', 'door_open_extra', 'something_new'] as const;
const CHARGE_METHODS = ['razorpay', 'wallet', 'other'] as const;

function walletRow(type: string, referenceType: string | null, withReference: boolean): WalletTransactionDetail {
  return {
    id: '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b',
    type,
    amountPaise: 5000,
    balanceAfterPaise: 12000,
    description: withReference ? 'A description' : null,
    referenceType,
    createdAt: '2026-11-08T10:15:30.000Z',
    walletId: 'a1b2c3d4-0000-4000-8000-000000000000',
    referenceId: withReference ? 'abcdef12-3456-7890-abcd-ef1234567890' : null,
  };
}

function paymentRow(status: string, method: string | null, withRefs: boolean): RazorpayPayment {
  return {
    id: 'c4d5e6f7-1111-4222-8333-444455556666',
    bookingId: 'b0b1b2b3-aaaa-4bbb-8ccc-ddddeeeeffff',
    amountPaise: 3000,
    status,
    paymentMethod: method,
    razorpayPaymentId: withRefs ? 'pay_Abc123' : null,
    capturedAt: withRefs ? '2026-11-08T10:16:00.000Z' : null,
    createdAt: '2026-11-08T10:15:30.000Z',
  };
}

function chargeRow(reason: string, method: ChargePayment['paymentMethod'], withRef: boolean): ChargePayment {
  return {
    id: 'pay-1',
    amountPaise: 3000,
    paymentMethod: method,
    razorpayPaymentId: withRef ? 'pay_Abc123' : null,
    createdAt: '2026-11-08T10:15:30.000Z',
    invoiceNumber: 'INV-2026-0042',
    reason,
  };
}

function everyDetail(): TransactionDetail[] {
  const all: TransactionDetail[] = [];
  for (const type of WALLET_TYPES) {
    for (const referenceType of REFERENCE_TYPES) {
      for (const withReference of [true, false]) {
        all.push({ source: 'wallet', data: walletRow(type, referenceType, withReference) });
      }
    }
  }
  for (const status of STATUSES) {
    for (const method of METHODS) {
      for (const withRefs of [true, false]) {
        all.push({ source: 'razorpay', data: paymentRow(status, method, withRefs) });
      }
    }
  }
  for (const reason of REASONS) {
    for (const method of CHARGE_METHODS) {
      for (const withRef of [true, false]) {
        all.push({ source: 'charge', data: chargeRow(reason, method, withRef) });
      }
    }
  }
  return all;
}

function textsOf(view: DetailView): LocalizedText[] {
  const texts: LocalizedText[] = [view.hero.label, view.hero.badge];
  for (const section of view.sections) {
    texts.push(section.title);
    for (const row of section.rows) {
      texts.push(row.label);
      if (row.value.kind === 'text') texts.push(row.value.text);
      if (row.note !== undefined) texts.push(row.note);
    }
  }
  return texts;
}

function usedKeys(): string[] {
  const keys = new Set<string>();
  for (const detail of everyDetail()) {
    for (const text of textsOf(buildDetailView(detail))) {
      for (const key of textKeys(text)) keys.add(key);
    }
  }
  return [...keys].sort();
}

function lookup(dictionary: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, part) => {
    return typeof node === 'object' && node !== null ? (node as Record<string, unknown>)[part] : undefined;
  }, dictionary);
}

function missingIn(dictionary: unknown): string[] {
  return usedKeys().filter((key) => {
    const value = lookup(dictionary, key);
    return typeof value !== 'string' || value.trim() === '';
  });
}

describe('detail page texts', () => {
  it('covers every kind of transaction, so the list of keys is real', () => {
    expect(usedKeys().length).toBeGreaterThan(40);
  });

  it('has every text the detail page can show in English', () => {
    expect(missingIn(en)).toEqual([]);
  });

  it('has every text the detail page can show in Hindi', () => {
    expect(missingIn(hi)).toEqual([]);
  });
});
