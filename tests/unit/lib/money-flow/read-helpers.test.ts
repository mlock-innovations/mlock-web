import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import {
  invalidResponse,
  isPaise,
  isRecord,
  readNullableText,
  readRequiredPaise,
  readRequiredText,
  readText,
  readWholeNumber,
} from '@/lib/money-flow/read-helpers';

describe('isRecord', () => {
  it.each([[{}], [{ a: 1 }]])('accepts an object (%j)', (value) => {
    expect(isRecord(value)).toBe(true);
  });
  it.each([[null], [undefined], [[]], ['x'], [5], [true]])('refuses %j', (value) => {
    expect(isRecord(value)).toBe(false);
  });
});

describe('isPaise', () => {
  it.each([[0], [1], [5000], [200000]])('accepts %j', (value) => {
    expect(isPaise(value)).toBe(true);
  });
  it.each([[-1], [1.5], [NaN], [Infinity], ['100'], [null], [undefined]])('refuses %j', (value) => {
    expect(isPaise(value)).toBe(false);
  });
});

describe('invalidResponse', () => {
  it('is a 502 the caller can treat as "outcome unknown"', () => {
    const error = invalidResponse();
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(502);
    expect(error.code).toBe('INVALID_RESPONSE');
  });
});

describe('readText', () => {
  it('keeps text and turns anything else into empty text', () => {
    expect(readText('INV-1')).toBe('INV-1');
    expect(readText('')).toBe('');
    expect(readText(undefined)).toBe('');
    expect(readText(5)).toBe('');
    expect(readText(null)).toBe('');
  });
});

describe('readNullableText', () => {
  it('keeps text, even empty, and turns anything else into null', () => {
    expect(readNullableText('x')).toBe('x');
    expect(readNullableText('')).toBe('');
    expect(readNullableText(undefined)).toBeNull();
    expect(readNullableText(5)).toBeNull();
    expect(readNullableText(null)).toBeNull();
  });
});

describe('readRequiredText', () => {
  it('keeps text that is there', () => {
    expect(readRequiredText('abc')).toBe('abc');
  });
  it.each([[''], [undefined], [null], [5]])('refuses %j', (value) => {
    expect(() => readRequiredText(value)).toThrow(ApiError);
  });
});

describe('readRequiredPaise', () => {
  it('keeps a whole number of paise', () => {
    expect(readRequiredPaise(0)).toBe(0);
    expect(readRequiredPaise(2500)).toBe(2500);
  });
  it.each([[-1], [1.5], ['5'], [undefined], [null]])('refuses %j', (value) => {
    expect(() => readRequiredPaise(value)).toThrow(ApiError);
  });
});

describe('readWholeNumber', () => {
  it('keeps a whole number at or above the minimum', () => {
    expect(readWholeNumber(1, 1)).toBe(1);
    expect(readWholeNumber(0, 0)).toBe(0);
    expect(readWholeNumber(57, 0)).toBe(57);
  });
  it.each([[0, 1], [-1, 0], [1.5, 0], ['5', 0], [undefined, 0], [NaN, 0]])('refuses %j with minimum %j', (value, min) => {
    expect(() => readWholeNumber(value, min)).toThrow(ApiError);
  });
});
