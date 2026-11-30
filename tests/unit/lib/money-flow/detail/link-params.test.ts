import { describe, expect, it } from 'vitest';
import { isValidDetailId, resolveSource } from '@/lib/money-flow/detail/link-params';

describe('resolveSource', () => {
  it('accepts the three sources a link can carry', () => {
    expect(resolveSource('wallet')).toBe('wallet');
    expect(resolveSource('razorpay')).toBe('razorpay');
    expect(resolveSource('charge')).toBe('charge');
  });

  it('answers null when the link carries no source or one that is not known', () => {
    expect(resolveSource(null)).toBeNull();
    expect(resolveSource(undefined)).toBeNull();
    expect(resolveSource('')).toBeNull();
    expect(resolveSource('WALLET')).toBeNull();
    expect(resolveSource(' wallet')).toBeNull();
    expect(resolveSource('constructor')).toBeNull();
    expect(resolveSource('other')).toBeNull();
  });
});

describe('isValidDetailId', () => {
  it('accepts an id in the 8-4-4-4-12 layout, in either letter case', () => {
    expect(isValidDetailId('3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b')).toBe(true);
    expect(isValidDetailId('3F2B8C1E-5A4D-4E6F-9B0A-1C2D3E4F5A6B')).toBe(true);
  });

  it('rejects anything else, including ids with extra characters around them', () => {
    expect(isValidDetailId('')).toBe(false);
    expect(isValidDetailId('abc')).toBe(false);
    expect(isValidDetailId('undefined')).toBe(false);
    expect(isValidDetailId(' 3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b')).toBe(false);
    expect(isValidDetailId('3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b ')).toBe(false);
    expect(isValidDetailId('3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b/extra')).toBe(false);
    expect(isValidDetailId('3f2b8c1e5a4d4e6f9b0a1c2d3e4f5a6b')).toBe(false);
    expect(isValidDetailId('zzzzzzzz-5a4d-4e6f-9b0a-1c2d3e4f5a6b')).toBe(false);
    expect(isValidDetailId("1' OR '1'='1")).toBe(false);
  });
});
