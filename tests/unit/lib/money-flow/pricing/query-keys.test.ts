import { describe, expect, it } from 'vitest';
import { PRICING_QUERY_KEYS } from '@/lib/money-flow/pricing/query-keys';

const request = { stationId: 's-1', lockerSize: 'small', durationMinutes: 60, couponCode: null };

describe('PRICING_QUERY_KEYS', () => {
  it('keeps the checked limits under their own entry, so an older page that keeps the raw answer cannot clash', () => {
    expect(PRICING_QUERY_KEYS.limits('s-1', 'small')).toEqual(['duration-limits', 'parsed', 's-1', 'small']);
  });
  it('keeps the checked price under its own entry for the same reason', () => {
    expect(PRICING_QUERY_KEYS.estimate(request).slice(0, 2)).toEqual(['estimate', 'parsed']);
  });
  it('gives a different entry for another station, size, length or coupon', () => {
    const base = JSON.stringify(PRICING_QUERY_KEYS.estimate(request));
    const others = [
      { ...request, stationId: 's-2' },
      { ...request, lockerSize: 'large' },
      { ...request, durationMinutes: 90 },
      { ...request, couponCode: 'SAVE5' },
    ].map((other) => JSON.stringify(PRICING_QUERY_KEYS.estimate(other)));
    expect(new Set([base, ...others]).size).toBe(5);
  });
  it('can be built before a length is chosen', () => {
    expect(() => PRICING_QUERY_KEYS.estimate({ ...request, durationMinutes: null })).not.toThrow();
  });
});
