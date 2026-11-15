import { describe, expect, it } from 'vitest';
import { nextPhotoIndex, photoIndexFromScroll } from '@/lib/stations/photo-carousel';

describe('nextPhotoIndex', () => {
  it('moves to the next photo', () => {
    expect(nextPhotoIndex(0, 3)).toBe(1);
    expect(nextPhotoIndex(1, 3)).toBe(2);
  });
  it('wraps from the last photo to the first', () => {
    expect(nextPhotoIndex(2, 3)).toBe(0);
  });
  it.each([[0], [1]])('stays at 0 with %s photo(s)', (count) => {
    expect(nextPhotoIndex(0, count)).toBe(0);
  });
});

describe('photoIndexFromScroll', () => {
  it('reads the photo from the scroll position', () => {
    expect(photoIndexFromScroll(0, 390, 3)).toBe(0);
    expect(photoIndexFromScroll(390, 390, 3)).toBe(1);
    expect(photoIndexFromScroll(780, 390, 3)).toBe(2);
  });
  it('rounds to the nearest photo while scrolling', () => {
    expect(photoIndexFromScroll(190, 390, 3)).toBe(0);
    expect(photoIndexFromScroll(200, 390, 3)).toBe(1);
  });
  it('never leaves the list', () => {
    expect(photoIndexFromScroll(-50, 390, 3)).toBe(0);
    expect(photoIndexFromScroll(5000, 390, 3)).toBe(2);
  });
  it.each([
    ['no width', 100, 0, 3],
    ['a negative width', 100, -1, 3],
    ['no photos', 100, 390, 0],
    ['NaN scroll', NaN, 390, 3],
    ['NaN width', 100, NaN, 3],
    ['Infinity scroll', Infinity, 390, 3],
  ])('is 0 for %s', (_l, scroll, width, count) => {
    expect(photoIndexFromScroll(scroll, width, count)).toBe(0);
  });
});
