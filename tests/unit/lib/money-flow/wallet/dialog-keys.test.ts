import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import type { RequestFailure } from '@/lib/money-flow/request-failure';
import { topupFailureDialog } from '@/lib/money-flow/wallet/outcome-dialog';
import type { TopupFlowOutcome } from '@/lib/money-flow/wallet/topup-flow';

const dropped: RequestFailure = { kind: 'connection-dropped', message: null, code: null, outcomeUnknown: true };
const refusedWithWords: RequestFailure = { kind: 'server', message: 'Refused', code: 'X', outcomeUnknown: false };
const refusedNoWords: RequestFailure = { kind: 'server', message: null, code: null, outcomeUnknown: false };

/** Every ending of a top-up, so that a new one cannot be added without its words being checked here. */
const OUTCOMES: readonly TopupFlowOutcome[] = [
  { kind: 'credited', amountPaise: 10000 },
  { kind: 'credit-pending', amountPaise: 10000 },
  { kind: 'cancelled' },
  { kind: 'payment-failed', description: 'Declined' },
  { kind: 'payment-failed', description: null },
  { kind: 'order-failed', failure: dropped },
  { kind: 'order-failed', failure: refusedWithWords },
  { kind: 'order-failed', failure: refusedNoWords },
];

function lookup(dictionary: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => {
    return node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined;
  }, dictionary);
}

describe('top-up dialog texts', () => {
  const keys = OUTCOMES.flatMap((outcome) => {
    const spec = topupFailureDialog(outcome);
    if (spec === null) return [];
    return [spec.titleKey, ...(spec.messageKey === null ? [] : [spec.messageKey])];
  });

  it('covers a real set of keys, so this guard cannot pass by checking nothing', () => {
    expect(new Set(keys).size).toBeGreaterThanOrEqual(3);
  });

  it.each([...new Set(keys)])('has text for %s in English and in Hindi', (key) => {
    expect(typeof lookup(en, key)).toBe('string');
    expect(typeof lookup(hi, key)).toBe('string');
    expect(lookup(en, key)).not.toBe('');
    expect(lookup(hi, key)).not.toBe('');
  });
});
