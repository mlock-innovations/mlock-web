import { describe, expect, it } from 'vitest';
import { chargeReasonKey, isDoorReason, walletChargeReason } from '@/lib/money-flow/labels/charge-reason';

describe('chargeReasonKey', () => {
  it('names the two reasons the server uses', () => {
    expect(chargeReasonKey('overtime_shortfall')).toBe('dues.reason.overtime_shortfall');
    expect(chargeReasonKey('door_open_extra')).toBe('dues.reason.door_open_extra');
  });

  it('gives the general label for any reason it does not know, so raw codes never reach a person', () => {
    expect(chargeReasonKey('something_new')).toBe('dues.reason.other');
    expect(chargeReasonKey('')).toBe('dues.reason.other');
  });
});

describe('isDoorReason', () => {
  it('is true for a door-related reason and false otherwise, as in the phone app', () => {
    expect(isDoorReason('door_open_extra')).toBe(true);
    expect(isDoorReason('Door left open')).toBe(true);
    expect(isDoorReason('overtime_shortfall')).toBe(false);
    expect(isDoorReason('')).toBe(false);
  });
});

describe('walletChargeReason', () => {
  it('turns what a wallet-paid charge was for into the same reason codes outstanding charges use', () => {
    expect(walletChargeReason('door_open')).toBe('door_open_extra');
    expect(walletChargeReason('overtime')).toBe('overtime_shortfall');
  });

  it('uses a neutral reason for a type it does not know, instead of guessing overtime', () => {
    expect(walletChargeReason('other')).toBe('other');
  });
});
