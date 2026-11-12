import { describe, expect, it } from 'vitest';
import { amenityIcon } from '@/lib/stations/amenities';

describe('amenityIcon', () => {
  it.each([
    ['24_hours', 'clock'],
    ['accessible', 'accessible'],
    ['covered', 'covered'],
    ['cctv', 'cctv'],
  ])('gives %s the %s icon', (code, icon) => {
    expect(amenityIcon(code)).toBe(icon);
  });

  it.each([['wifi'], [''], ['CCTV'], ['constructor'], ['toString'], ['__proto__']])('gives %s the generic icon', (code) => {
    expect(amenityIcon(code)).toBe('generic');
  });
});
