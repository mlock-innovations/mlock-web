import { describe, expect, it } from 'vitest';
import { sizeAccent } from '@/lib/booking-flow/duration/size-accent';

describe('sizeAccent', () => {
  it('uses the phone app colours', () => {
    expect(sizeAccent('small')).toBe('#2563eb');
    expect(sizeAccent('medium')).toBe('#16a34a');
    expect(sizeAccent('large')).toBe('#c2410c');
    expect(sizeAccent('phone')).toBe('#7c3aed');
  });
  it('is dark slate for a size it does not know, including names an object would wrongly answer', () => {
    for (const size of ['xl', '', 'constructor', '__proto__', 'toString', 'hasOwnProperty']) {
      expect(sizeAccent(size)).toBe('#0f172a');
    }
  });
});
