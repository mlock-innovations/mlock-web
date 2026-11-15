import { describe, expect, it } from 'vitest';
import { readRouteId } from '@/lib/money-flow/detail/link-params';

describe('readRouteId', () => {
  it('returns the id as it is', () => {
    expect(readRouteId('3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b')).toBe('3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b');
  });

  it('takes the first one when the route gives a list', () => {
    expect(readRouteId(['first', 'second'])).toBe('first');
  });

  it('gives an empty id when there is none, so the page says "not found"', () => {
    expect(readRouteId(undefined)).toBe('');
    expect(readRouteId([])).toBe('');
  });
});
