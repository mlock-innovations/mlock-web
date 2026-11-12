import { describe, expect, it } from 'vitest';
import { phoneBalanceState } from '@/lib/money-flow/phone-storage/eligibility';
import { noPhoneStep, yesPhoneStep } from '@/lib/money-flow/phone-storage/next-step';

const enough = phoneBalanceState(10000);

describe('noPhoneStep', () => {
  it('carries on with no phone', () => {
    expect(noPhoneStep()).toEqual({ kind: 'duration', hasPhone: false });
  });
});

describe('yesPhoneStep', () => {
  it('carries on with a phone when the wallet is enough and a real PIN is set', () => {
    expect(yesPhoneStep(enough, { hasPin: true, isTemporary: false })).toEqual({ kind: 'duration', hasPhone: true });
  });

  it('asks for a new PIN when there is none', () => {
    expect(yesPhoneStep(enough, { hasPin: false, isTemporary: false })).toEqual({ kind: 'pin-setup', mode: 'create' });
  });

  it('asks to change a temporary PIN', () => {
    expect(yesPhoneStep(enough, { hasPin: true, isTemporary: true })).toEqual({ kind: 'pin-setup', mode: 'change' });
  });

  it('is blocked when the balance is short or not known, whatever the PIN is', () => {
    const pin = { hasPin: true, isTemporary: false };
    expect(yesPhoneStep(phoneBalanceState(9999), pin)).toEqual({ kind: 'blocked-balance' });
    expect(yesPhoneStep(phoneBalanceState(null), pin)).toEqual({ kind: 'blocked-balance' });
    expect(yesPhoneStep(phoneBalanceState(null), null)).toEqual({ kind: 'blocked-balance' });
  });

  it('is blocked, never sent to create a PIN, when the PIN status is not known', () => {
    expect(yesPhoneStep(enough, null)).toEqual({ kind: 'blocked-pin-unknown' });
  });
});
