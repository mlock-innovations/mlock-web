import { describe, expect, it } from 'vitest';
import { checkBeforePay, phoneNote, phoneRequiredPaise, walletRow } from '@/lib/booking-flow/payment/payment-check';

describe('phoneRequiredPaise', () => {
  it('is nothing when no phone is going in', () => {
    expect(phoneRequiredPaise('wallet', 5000, false)).toBe(0);
  });
  it('is Rs 100 when the booking is paid another way', () => {
    expect(phoneRequiredPaise('razorpay', 5000, true)).toBe(10000);
  });
  it('is Rs 100 on top of the booking when the wallet pays for it', () => {
    expect(phoneRequiredPaise('wallet', 5000, true)).toBe(15000);
  });
});

describe('checkBeforePay', () => {
  const facts = { method: 'wallet', amountPaise: 8000, hasPhone: false, balancePaise: 20000 } as const;
  it('lets a wallet payment through when the balance covers it', () => {
    expect(checkBeforePay(facts)).toEqual({ kind: 'ok' });
    expect(checkBeforePay({ ...facts, balancePaise: 8000 })).toEqual({ kind: 'ok' });
  });
  it('says the wallet is short, with both numbers', () => {
    expect(checkBeforePay({ ...facts, balancePaise: 7999 })).toEqual({ kind: 'wallet-short', balancePaise: 7999, amountPaise: 8000 });
  });
  it('says "not known" (never "short") when the balance could not be read for a wallet payment', () => {
    expect(checkBeforePay({ ...facts, balancePaise: null })).toEqual({ kind: 'balance-unknown' });
  });
  it('does not need the balance for a card payment without a phone', () => {
    expect(checkBeforePay({ ...facts, method: 'razorpay', balancePaise: null })).toEqual({ kind: 'ok' });
    expect(checkBeforePay({ ...facts, method: 'razorpay', balancePaise: 0 })).toEqual({ kind: 'ok' });
  });
  it('needs the balance for a card payment with a phone, and says "not known" when it is missing', () => {
    expect(checkBeforePay({ ...facts, method: 'razorpay', hasPhone: true, balancePaise: null })).toEqual({ kind: 'balance-unknown' });
  });
  it('keeps Rs 100 in the wallet for a phone paid by card', () => {
    expect(checkBeforePay({ ...facts, method: 'razorpay', hasPhone: true, balancePaise: 9999 })).toEqual({
      kind: 'phone-short',
      method: 'razorpay',
      balancePaise: 9999,
      requiredPaise: 10000,
    });
    expect(checkBeforePay({ ...facts, method: 'razorpay', hasPhone: true, balancePaise: 10000 })).toEqual({ kind: 'ok' });
  });
  it('keeps Rs 100 beyond the booking for a phone paid by wallet', () => {
    expect(checkBeforePay({ ...facts, hasPhone: true, balancePaise: 17999 })).toEqual({
      kind: 'phone-short',
      method: 'wallet',
      balancePaise: 17999,
      requiredPaise: 18000,
    });
    expect(checkBeforePay({ ...facts, hasPhone: true, balancePaise: 18000 })).toEqual({ kind: 'ok' });
  });
  it('reports the wallet being short before the phone rule when both apply', () => {
    expect(checkBeforePay({ ...facts, hasPhone: true, balancePaise: 100 }).kind).toBe('wallet-short');
  });
});

describe('walletRow', () => {
  it('shows a spinner while the balance is being read', () => {
    expect(walletRow({ loading: true, balancePaise: null, amountPaise: 8000 })).toEqual({ kind: 'loading' });
  });
  it('says the balance is unavailable, not zero, when it is not known', () => {
    expect(walletRow({ loading: false, balancePaise: null, amountPaise: 8000 })).toEqual({ kind: 'unavailable' });
  });
  it('says enough, or short with the missing amount', () => {
    expect(walletRow({ loading: false, balancePaise: 9000, amountPaise: 8000 })).toEqual({ kind: 'enough', balancePaise: 9000 });
    expect(walletRow({ loading: false, balancePaise: 3000, amountPaise: 8000 })).toEqual({ kind: 'short', balancePaise: 3000, shortfallPaise: 5000 });
  });
});

describe('phoneNote', () => {
  it('shows nothing when no phone is going in', () => {
    expect(phoneNote({ method: 'wallet', amountPaise: 8000, hasPhone: false, balancePaise: 50000 })).toBeNull();
  });
  it('says the requirement is met', () => {
    expect(phoneNote({ method: 'wallet', amountPaise: 8000, hasPhone: true, balancePaise: 18000 })).toEqual({ kind: 'met', requiredPaise: 18000 });
  });
  it('says how much is missing', () => {
    expect(phoneNote({ method: 'razorpay', amountPaise: 8000, hasPhone: true, balancePaise: 4000 })).toEqual({ kind: 'short', requiredPaise: 10000, shortfallPaise: 6000 });
  });
  it('says "not known" when the balance is not known', () => {
    expect(phoneNote({ method: 'razorpay', amountPaise: 8000, hasPhone: true, balancePaise: null })).toEqual({ kind: 'unknown', requiredPaise: 10000 });
  });
});
