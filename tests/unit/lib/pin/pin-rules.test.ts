import { describe, expect, it } from 'vitest';
import {
  digitsOnly,
  PIN_LENGTH,
  pinEntryState,
  pinMode,
  pinReminderMode,
  pinRowSubtitle,
  readPinMode,
} from '@/lib/pin/pin-rules';

describe('PIN_LENGTH', () => {
  it('is six digits', () => {
    expect(PIN_LENGTH).toBe(6);
  });
});

describe('digitsOnly', () => {
  it('keeps digits and drops letters, spaces and symbols', () => {
    expect(digitsOnly('12 34-ab56')).toBe('123456');
  });

  it('never keeps more than six digits', () => {
    expect(digitsOnly('12345678')).toBe('123456');
  });

  it('keeps leading zeros', () => {
    expect(digitsOnly('012345')).toBe('012345');
  });

  it('gives an empty answer for text with no digits', () => {
    expect(digitsOnly('abc')).toBe('');
    expect(digitsOnly('')).toBe('');
  });
});

describe('pinEntryState', () => {
  it('cannot be saved while empty', () => {
    expect(pinEntryState('', '')).toEqual({ bothFilled: false, mismatch: false, canSave: false });
  });

  it('cannot be saved while either box is short, and shows no mismatch yet', () => {
    expect(pinEntryState('12345', '12345')).toEqual({ bothFilled: false, mismatch: false, canSave: false });
    expect(pinEntryState('123456', '123')).toEqual({ bothFilled: false, mismatch: false, canSave: false });
  });

  it('can be saved when both boxes are full and the same', () => {
    expect(pinEntryState('123456', '123456')).toEqual({ bothFilled: true, mismatch: false, canSave: true });
  });

  it('shows a mismatch, and cannot be saved, when both are full and different', () => {
    expect(pinEntryState('123456', '123457')).toEqual({ bothFilled: true, mismatch: true, canSave: false });
  });
});

describe('pinMode', () => {
  it('is create when there is no PIN, and change when there is one', () => {
    expect(pinMode({ hasPin: false, isTemporary: false })).toBe('create');
    expect(pinMode({ hasPin: true, isTemporary: false })).toBe('change');
    expect(pinMode({ hasPin: true, isTemporary: true })).toBe('change');
  });
});

describe('pinReminderMode', () => {
  it('shows nothing while the PIN status is not known', () => {
    expect(pinReminderMode(null)).toBeNull();
  });

  it('shows nothing for a real PIN', () => {
    expect(pinReminderMode({ hasPin: true, isTemporary: false })).toBeNull();
  });

  it('asks to create a PIN when there is none', () => {
    expect(pinReminderMode({ hasPin: false, isTemporary: false })).toBe('create');
  });

  it('asks to change a temporary PIN', () => {
    expect(pinReminderMode({ hasPin: true, isTemporary: true })).toBe('change');
  });
});

describe('pinRowSubtitle', () => {
  it('says temporary first, then set, then not set', () => {
    expect(pinRowSubtitle({ hasPin: true, isTemporary: true })).toBe('temporary');
    expect(pinRowSubtitle({ hasPin: true, isTemporary: false })).toBe('set');
    expect(pinRowSubtitle({ hasPin: false, isTemporary: false })).toBe('notSet');
  });
});

describe('readPinMode', () => {
  it('reads change, and treats anything else as create', () => {
    expect(readPinMode('change')).toBe('change');
    expect(readPinMode('create')).toBe('create');
    expect(readPinMode('')).toBe('create');
    expect(readPinMode(null)).toBe('create');
    expect(readPinMode('banana')).toBe('create');
  });
});
