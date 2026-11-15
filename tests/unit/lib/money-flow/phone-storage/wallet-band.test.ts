import { describe, expect, it } from 'vitest';
import { phoneBalanceState } from '@/lib/money-flow/phone-storage/eligibility';
import { walletBand } from '@/lib/money-flow/phone-storage/wallet-band';

describe('walletBand', () => {
  it('is loading while the balance is being fetched, whatever it showed before', () => {
    expect(walletBand(true, phoneBalanceState(50000))).toEqual({ kind: 'loading' });
    expect(walletBand(true, phoneBalanceState(null))).toEqual({ kind: 'loading' });
  });
  it('says the balance is unavailable when it could not be read, never "short"', () => {
    expect(walletBand(false, phoneBalanceState(null))).toEqual({ kind: 'unavailable' });
  });
  it('says enough at exactly the minimum', () => {
    expect(walletBand(false, phoneBalanceState(10000))).toEqual({ kind: 'enough', balancePaise: 10000 });
  });
  it('says enough above the minimum', () => {
    expect(walletBand(false, phoneBalanceState(50000))).toEqual({ kind: 'enough', balancePaise: 50000 });
  });
  it('says how far short, one paisa under the minimum', () => {
    expect(walletBand(false, phoneBalanceState(9999))).toEqual({ kind: 'short', balancePaise: 9999, shortfallPaise: 1 });
  });
  it('says short by the whole minimum for an empty wallet', () => {
    expect(walletBand(false, phoneBalanceState(0))).toEqual({ kind: 'short', balancePaise: 0, shortfallPaise: 10000 });
  });
});
