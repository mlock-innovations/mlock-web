import { describe, expect, it } from 'vitest';
import { attemptSignature, createAttemptKeeper, newIdempotencyKey } from '@/lib/booking-flow/payment/idempotency';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newIdempotencyKey', () => {
  it('uses the browser to make a key when it can', () => {
    expect(newIdempotencyKey({ randomUUID: () => 'fixed-uuid' })).toBe('fixed-uuid');
  });
  it('still makes a valid version 4 UUID when the browser has no randomUUID (plain http)', () => {
    const key = newIdempotencyKey({
      getRandomValues: (bytes) => {
        bytes.fill(0xff);
        return bytes;
      },
    });
    expect(key).toMatch(UUID);
  });
  it('makes a different valid key each time with the real crypto', () => {
    const a = newIdempotencyKey();
    const b = newIdempotencyKey();
    expect(a).toMatch(UUID);
    expect(a).not.toBe(b);
  });
});

describe('attemptSignature', () => {
  const parts = { lockerId: 'l-1', durationMinutes: 60, method: 'wallet', couponCode: null, hasPhone: false } as const;
  it('is the same for the same choice', () => {
    expect(attemptSignature(parts)).toBe(attemptSignature({ ...parts }));
  });
  it.each([
    { lockerId: 'l-2' },
    { durationMinutes: 90 },
    { method: 'razorpay' },
    { couponCode: 'SAVE5' },
    { hasPhone: true },
  ] as const)('changes when %j changes', (change) => {
    expect(attemptSignature({ ...parts, ...change })).not.toBe(attemptSignature(parts));
  });
});

describe('createAttemptKeeper', () => {
  it('gives the same key again for the same choice, so a repeat replays the same booking', () => {
    let n = 0;
    const keeper = createAttemptKeeper(() => `key-${(n += 1)}`);
    expect(keeper.keyFor('a')).toBe('key-1');
    expect(keeper.keyFor('a')).toBe('key-1');
  });
  it('gives a new key for a different choice', () => {
    let n = 0;
    const keeper = createAttemptKeeper(() => `key-${(n += 1)}`);
    keeper.keyFor('a');
    expect(keeper.keyFor('b')).toBe('key-2');
    expect(keeper.keyFor('a')).toBe('key-3');
  });
  it('gives a new key after the attempt is finished', () => {
    let n = 0;
    const keeper = createAttemptKeeper(() => `key-${(n += 1)}`);
    keeper.keyFor('a');
    keeper.finish();
    expect(keeper.keyFor('a')).toBe('key-2');
  });
});
