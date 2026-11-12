import { describe, expect, it } from 'vitest';
import {
  TOPUP_PRESET_RUPEES,
  amountPaiseFromChoice,
  checkTopupAmount,
  sanitizeAmountInput,
} from '@/lib/money-flow/wallet/topup-amount';

const known = (paise: number) => ({ known: true, paise });

describe('TOPUP_PRESET_RUPEES', () => {
  it('offers the same four amounts as the phone app', () => {
    expect([...TOPUP_PRESET_RUPEES]).toEqual([50, 100, 200, 500]);
  });
});

describe('sanitizeAmountInput', () => {
  it.each([
    ['150', '150'],
    ['1a5-0', '150'],
    ['₹ 2,000', '2000'],
    ['', ''],
    ['abc', ''],
    ['123456789', '1234567'],
  ])('%j becomes %j', (input, expected) => {
    expect(sanitizeAmountInput(input)).toBe(expected);
  });
});

describe('amountPaiseFromChoice', () => {
  it('uses a chosen preset', () => {
    expect(amountPaiseFromChoice({ presetRupees: 200, customText: '' })).toBe(20000);
  });

  it('prefers the preset when both are present, like the phone app', () => {
    expect(amountPaiseFromChoice({ presetRupees: 100, customText: '999' })).toBe(10000);
  });

  it('turns typed rupees into paise', () => {
    expect(amountPaiseFromChoice({ presetRupees: null, customText: '75' })).toBe(7500);
    expect(amountPaiseFromChoice({ presetRupees: null, customText: '0050' })).toBe(5000);
  });

  it.each([[''], ['0'], ['000'], ['abc']])('gives no amount for %j', (customText) => {
    expect(amountPaiseFromChoice({ presetRupees: null, customText })).toBeNull();
  });

  it('cannot be made to overflow by typing a very long number', () => {
    const paise = amountPaiseFromChoice({ presetRupees: null, customText: '99999999999999999999' });
    expect(paise).toBe(999999900);
    expect(Number.isSafeInteger(paise)).toBe(true);
  });
});

describe('checkTopupAmount', () => {
  it('asks for an amount when there is none', () => {
    expect(checkTopupAmount({ amountPaise: null, balance: known(0) })).toEqual({ ok: false, reason: 'enter-amount' });
  });

  it('refuses less than 50 rupees', () => {
    expect(checkTopupAmount({ amountPaise: 4900, balance: known(0) })).toEqual({
      ok: false,
      reason: 'below-minimum',
      minPaise: 5000,
    });
  });

  it('accepts exactly 50 rupees', () => {
    expect(checkTopupAmount({ amountPaise: 5000, balance: known(0) })).toEqual({ ok: true, amountPaise: 5000 });
  });

  it('accepts topping up to exactly 2,000 rupees', () => {
    expect(checkTopupAmount({ amountPaise: 150000, balance: known(50000) })).toEqual({ ok: true, amountPaise: 150000 });
  });

  it('refuses going over 2,000 rupees and says how much can still be added', () => {
    expect(checkTopupAmount({ amountPaise: 150100, balance: known(50000) })).toEqual({
      ok: false,
      reason: 'above-maximum',
      maxAddPaise: 150000,
      maxAddRupees: 1500,
    });
  });

  it('says 0 rupees can be added when the wallet is full', () => {
    expect(checkTopupAmount({ amountPaise: 5000, balance: known(200000) })).toEqual({
      ok: false,
      reason: 'above-maximum',
      maxAddPaise: 0,
      maxAddRupees: 0,
    });
  });

  it('rounds the rupees that can be added down', () => {
    expect(checkTopupAmount({ amountPaise: 200000, balance: known(150050) })).toMatchObject({
      reason: 'above-maximum',
      maxAddPaise: 49950,
      maxAddRupees: 499,
    });
  });

  it('says the balance is unknown, not full, when it could not be read', () => {
    expect(checkTopupAmount({ amountPaise: 10000, balance: { known: false, paise: 0 } })).toEqual({
      ok: false,
      reason: 'balance-unknown',
    });
  });

  it('still tells a too-small amount first when the balance is unknown', () => {
    expect(checkTopupAmount({ amountPaise: 100, balance: { known: false, paise: 0 } })).toMatchObject({
      reason: 'below-minimum',
    });
  });
});
