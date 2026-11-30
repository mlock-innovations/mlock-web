import type { PaymentMethod } from '@/lib/money-flow/types';

/** The two things we use from the browser's crypto, so a test can pass a fake. */
export interface CryptoLike {
  readonly randomUUID?: () => string;
  readonly getRandomValues?: (bytes: Uint8Array) => Uint8Array;
}

/**
 * A fresh random key for one booking attempt. The server wants a proper UUID. The browser only offers
 * randomUUID on secure pages (https or localhost), so on plain http a version 4 UUID is built by hand from
 * the browser's random bytes, which is just as good.
 */
export function newIdempotencyKey(cryptoSource: CryptoLike = globalThis.crypto): string {
  if (typeof cryptoSource.randomUUID === 'function') return cryptoSource.randomUUID();
  if (typeof cryptoSource.getRandomValues !== 'function') throw new Error('No secure random source is available');
  const bytes = cryptoSource.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export interface AttemptParts {
  readonly lockerId: string;
  readonly durationMinutes: number;
  readonly method: PaymentMethod;
  readonly couponCode: string | null;
  readonly hasPhone: boolean;
}

/** What makes two taps "the same booking": same locker, length, way of paying, coupon and phone choice. */
export function attemptSignature(parts: AttemptParts): string {
  return [parts.lockerId, parts.durationMinutes, parts.method, parts.couponCode ?? '', parts.hasPhone ? 'phone' : ''].join('|');
}

export interface AttemptKeeper {
  /** The key for this choice: the one already in use if it is the same choice, otherwise a new one. */
  keyFor(signature: string): string;
  /** The outcome is known, so the next tap is a new booking with a new key. */
  finish(): void;
}

/**
 * Keeps one key per unfinished booking attempt. When it is not known whether the server saved the booking (the
 * connection dropped), the key is kept and the next tap repeats the same request, which the server answers
 * with the booking it already made instead of making a second one and charging twice.
 */
export function createAttemptKeeper(makeKey: () => string = newIdempotencyKey): AttemptKeeper {
  let current: { readonly key: string; readonly signature: string } | null = null;
  return {
    keyFor(signature) {
      if (current === null || current.signature !== signature) current = { key: makeKey(), signature };
      return current.key;
    },
    finish() {
      current = null;
    },
  };
}
