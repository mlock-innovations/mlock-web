import { describe, expect, it } from 'vitest';
import { sizeStyle } from '@/lib/stations/size-style';

describe('sizeStyle', () => {
  it.each([
    ['phone', 56, '#D8B4FE'],
    ['small', 72, '#93C5FD'],
    ['medium', 100, '#86EFAC'],
    ['large', 140, '#FDBA74'],
  ])('gives %s a door %s px tall with handle %s', (size, height, handle) => {
    expect(sizeStyle(size).cellHeight).toBe(height);
    expect(sizeStyle(size).handleColor).toBe(handle);
  });
  it.each([['xl'], [''], ['constructor'], ['toString'], ['__proto__']])('gives %s the Medium look', (size) => {
    expect(sizeStyle(size)).toEqual(sizeStyle('medium'));
  });
  it('gives every size a different door height, except the Medium fallback', () => {
    const heights = ['phone', 'small', 'medium', 'large'].map((s) => sizeStyle(s).cellHeight);
    expect(new Set(heights).size).toBe(4);
  });
});
