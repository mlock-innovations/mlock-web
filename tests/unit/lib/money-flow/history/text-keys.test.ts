import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { textKeys } from '@/lib/i18n/localized-text';
import { FLOW_FILTERS, TX_FILTERS } from '@/lib/money-flow/history/categories';
import { describeHistoryItem } from '@/lib/money-flow/history/history-row';
import type { HistoryItem } from '@/lib/money-flow/history/types';
import { transactionBlurb } from '@/lib/money-flow/labels/transaction-text';
import { chargeItem, razorpayItem, walletItem } from './fixtures';

function lookup(dictionary: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => {
    return node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined;
  }, dictionary);
}

const WALLET_TYPES = [
  'credit_topup',
  'credit_refund',
  'credit_cashback',
  'credit_admin',
  'debit_admin',
  'debit_booking_due',
  'debit_booking',
  'brand_new',
];
const REFERENCES = [null, 'overtime', 'door_open'];
const STATUSES = ['captured', 'failed', 'created', 'authorized', 'refunded', 'brand_new'];
const METHODS = ['upi', 'card', 'netbanking', 'wallet', null];
const REASONS = ['overtime_shortfall', 'door_open_extra', 'brand_new'];

/** One item of every kind a person can see, so no new kind can be added without its words being checked here. */
function everyItem(): HistoryItem[] {
  return [
    ...WALLET_TYPES.flatMap((type) => REFERENCES.map((referenceType) => walletItem({ type, referenceType }))),
    ...STATUSES.flatMap((status) => METHODS.map((paymentMethod) => razorpayItem({ status, paymentMethod }))),
    ...REASONS.map((reason) => chargeItem({ reason })),
  ];
}

function everyKey(): string[] {
  const fromRows = everyItem().flatMap((item) => {
    const row = describeHistoryItem(item);
    return [
      ...textKeys(row.title),
      ...(row.subtitle === null ? [] : textKeys(row.subtitle)),
      ...textKeys(row.badge.label),
      ...(row.trailing.kind === 'status' ? textKeys(row.trailing.text) : []),
    ];
  });
  const fromBlurbs = WALLET_TYPES.flatMap((type) =>
    REFERENCES.flatMap((reference) => {
      const blurb = transactionBlurb(type, reference);
      return blurb === null ? [] : textKeys(blurb);
    }),
  );
  const fromFilters = [...TX_FILTERS, ...FLOW_FILTERS].map((filter) => filter.labelKey);
  return [...new Set([...fromRows, ...fromBlurbs, ...fromFilters])];
}

describe('wallet history texts', () => {
  const keys = everyKey();

  it('covers a real set of keys, so this guard cannot pass by checking nothing', () => {
    expect(keys.length).toBeGreaterThanOrEqual(30);
  });

  it.each(keys)('has text for %s in English and in Hindi', (key) => {
    expect(typeof lookup(en, key)).toBe('string');
    expect(typeof lookup(hi, key)).toBe('string');
    expect(lookup(en, key)).not.toBe('');
    expect(lookup(hi, key)).not.toBe('');
  });

  it('keeps the booking number slot in both languages', () => {
    expect(lookup(en, 'wallet.tx.bookingRef')).toContain('{{id}}');
    expect(lookup(hi, 'wallet.tx.bookingRef')).toContain('{{id}}');
  });
});
