import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseStationAvailability } from '@/lib/stations/parse-availability';

const ok = {
  availability: {
    totalAvailable: 3,
    totalLockers: 10,
    sizes: [
      { size: 'small', displayName: 'Small', total: 6, available: 2 },
      { size: 'large', displayName: 'Large', total: 4, available: 1 },
    ],
  },
};

describe('parseStationAvailability', () => {
  it('reads the totals and every size', () => {
    expect(parseStationAvailability(ok)).toEqual({
      totalAvailable: 3,
      totalLockers: 10,
      sizes: [
        { size: 'small', displayName: 'Small', total: 6, available: 2 },
        { size: 'large', displayName: 'Large', total: 4, available: 1 },
      ],
    });
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'x'],
    ['no availability', {}],
    ['availability that is not an object', { availability: 'x' }],
  ])('refuses %s', (_l, data) => {
    expect(() => parseStationAvailability(data)).toThrow(ApiError);
  });

  it.each([
    ['missing', undefined],
    ['text', '3'],
    ['a fraction', 1.5],
    ['negative', -1],
    ['NaN', NaN],
    ['null', null],
  ])('refuses a total that is %s, because the choose-a-locker button depends on it', (_l, value) => {
    expect(() => parseStationAvailability({ availability: { ...ok.availability, totalAvailable: value } })).toThrow(ApiError);
    expect(() => parseStationAvailability({ availability: { ...ok.availability, totalLockers: value } })).toThrow(ApiError);
  });

  it('accepts a total of zero', () => {
    expect(parseStationAvailability({ availability: { totalAvailable: 0, totalLockers: 0 } })).toEqual({
      totalAvailable: 0,
      totalLockers: 0,
      sizes: [],
    });
  });

  it('has no sizes when the sizes are missing or not a list', () => {
    const base = { totalAvailable: 1, totalLockers: 1 };
    expect(parseStationAvailability({ availability: base }).sizes).toEqual([]);
    expect(parseStationAvailability({ availability: { ...base, sizes: 'x' } }).sizes).toEqual([]);
  });

  it.each([
    ['not an object', 'x'],
    ['no size', { total: 1, available: 1 }],
    ['an empty size', { size: '', total: 1, available: 1 }],
    ['a fractional total', { size: 's', total: 1.5, available: 1 }],
    ['a negative available', { size: 's', total: 1, available: -1 }],
    ['a text available', { size: 's', total: 1, available: '1' }],
    ['a missing total', { size: 's', available: 1 }],
  ])('leaves out a size row with %s', (_l, row) => {
    const result = parseStationAvailability({ availability: { totalAvailable: 1, totalLockers: 1, sizes: [row, ok.availability.sizes[0]] } });
    expect(result.sizes).toHaveLength(1);
  });

  it('falls back to the size name when the display name is missing', () => {
    const result = parseStationAvailability({
      availability: { totalAvailable: 1, totalLockers: 1, sizes: [{ size: 'phone', total: 1, available: 1 }] },
    });
    expect(result.sizes[0]?.displayName).toBe('phone');
  });
});
