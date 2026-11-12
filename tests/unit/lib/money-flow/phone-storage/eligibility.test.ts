import { describe, expect, it } from 'vitest';
import { phoneBalanceState } from '@/lib/money-flow/phone-storage/eligibility';

describe('phoneBalanceState', () => {
  it('is unknown when the balance could not be loaded, never zero', () => {
    expect(phoneBalanceState(null)).toEqual({ kind: 'unknown' });
  });
  it('is enough at exactly Rs. 100 and above', () => {
    expect(phoneBalanceState(10000)).toEqual({ kind: 'enough', balancePaise: 10000 });
    expect(phoneBalanceState(250000)).toEqual({ kind: 'enough', balancePaise: 250000 });
  });
  it('is short below Rs. 100, with how much is missing', () => {
    expect(phoneBalanceState(9999)).toEqual({ kind: 'short', balancePaise: 9999, shortfallPaise: 1 });
    expect(phoneBalanceState(0)).toEqual({ kind: 'short', balancePaise: 0, shortfallPaise: 10000 });
  });
});
