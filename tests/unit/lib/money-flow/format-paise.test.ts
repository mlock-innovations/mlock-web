import { describe, expect, it } from 'vitest';
import { formatPaise, paiseToRupeeString } from '@/lib/money-flow/format-paise';

describe('formatPaise', () => {
  it.each([
    [0, '₹0'],
    [10000, '₹100'],
    [2000, '₹20'],
    [150000, '₹1500'],
    [2050, '₹20.50'],
    [2005, '₹20.05'],
    [1, '₹0.01'],
    [99, '₹0.99'],
    [10001, '₹100.01'],
  ])('writes %s paise as %s', (paise, text) => {
    expect(formatPaise(paise)).toBe(text);
  });

  it('never rounds a part of a rupee away', () => {
    expect(formatPaise(2050)).not.toBe('₹21');
    expect(formatPaise(2050)).not.toBe('₹20');
  });

  it.each([[NaN], [Infinity], [-Infinity]])('writes %s as ₹0 rather than something misleading', (value) => {
    expect(formatPaise(value)).toBe('₹0');
  });
});

describe('paiseToRupeeString', () => {
  it.each([
    [10000, '100'],
    [2050, '20.50'],
    [0, '0'],
    [5, '0.05'],
    [NaN, '0'],
  ])('writes %s paise as %s', (paise, text) => {
    expect(paiseToRupeeString(paise)).toBe(text);
  });
});
