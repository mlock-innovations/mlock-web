import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { razorpayOutcomeDialog, walletOutcomeDialog } from '@/lib/money-flow/dues/outcome-dialog';
import type { DueDialogSpec } from '@/lib/money-flow/dues/outcome-dialog';
import type { RequestFailure } from '@/lib/money-flow/request-failure';

const dropped: RequestFailure = { kind: 'connection-dropped', message: null, code: null, outcomeUnknown: true };
const refusedWithWords: RequestFailure = { kind: 'server', message: 'Refused', code: 'X', outcomeUnknown: false };
const refusedNoWords: RequestFailure = { kind: 'server', message: null, code: null, outcomeUnknown: false };

/** Every distinct dialog the payment flow can produce. */
function everyDialog(): DueDialogSpec[] {
  const specs: (DueDialogSpec | null)[] = [
    walletOutcomeDialog({ kind: 'paid' }),
    walletOutcomeDialog({ kind: 'failed', failure: dropped }),
    walletOutcomeDialog({ kind: 'failed', failure: refusedWithWords }),
    walletOutcomeDialog({ kind: 'failed', failure: refusedNoWords }),
    razorpayOutcomeDialog({ kind: 'cleared' }),
    razorpayOutcomeDialog({ kind: 'received-pending' }),
    razorpayOutcomeDialog({ kind: 'cancelled' }),
    razorpayOutcomeDialog({ kind: 'payment-failed', description: 'Declined' }),
    razorpayOutcomeDialog({ kind: 'payment-failed', description: null }),
    razorpayOutcomeDialog({ kind: 'order-failed', failure: dropped }),
    razorpayOutcomeDialog({ kind: 'order-failed', failure: refusedWithWords }),
    razorpayOutcomeDialog({ kind: 'order-failed', failure: refusedNoWords }),
  ];
  return specs.filter((spec): spec is DueDialogSpec => spec !== null);
}

function lookup(dictionary: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => {
    return node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined;
  }, dictionary);
}

describe('payment dialog texts', () => {
  const keys = everyDialog().flatMap((spec) => [spec.titleKey, ...(spec.messageKey === null ? [] : [spec.messageKey])]);

  it('covers a real set of keys, so this guard cannot pass by checking nothing', () => {
    expect(new Set(keys).size).toBeGreaterThanOrEqual(10);
  });

  it.each([...new Set(keys)])('has text for %s in English and in Hindi', (key) => {
    expect(typeof lookup(en, key)).toBe('string');
    expect(typeof lookup(hi, key)).toBe('string');
    expect(lookup(en, key)).not.toBe('');
    expect(lookup(hi, key)).not.toBe('');
  });
});
