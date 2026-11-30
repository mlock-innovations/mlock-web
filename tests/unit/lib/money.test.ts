import { describe, expect, it } from 'vitest';
import { formatPaise, paiseToRupeeString } from '@/lib/money';

// All money moves through the system as whole paise. These two functions are the only place it
// becomes text for a person, so they must never round an amount away.
describe('formatPaise', () => {
  it.each([
    [0, '₹0'],
    [2000, '₹20'],
    [2050, '₹20.50'],
    [99, '₹0.99'],
    [1999, '₹19.99'],
    [150000, '₹1500'],
    [Number.NaN, '₹0'],
    [Number.POSITIVE_INFINITY, '₹0'],
  ])('shows %s paise as %s', (paise, expected) => {
    expect(formatPaise(paise)).toBe(expected);
  });
});

describe('paiseToRupeeString', () => {
  it.each([
    [2000, '20'],
    [2050, '20.50'],
    [0, '0'],
    [Number.NaN, '0'],
  ])('turns %s paise into %s', (paise, expected) => {
    expect(paiseToRupeeString(paise)).toBe(expected);
  });
});
