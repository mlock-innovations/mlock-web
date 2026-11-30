import { describe, expect, it } from 'vitest';
import { readPaymentHandoff } from '@/lib/booking-flow/payment/read-handoff';

const base: Record<string, string> = {
  stationId: 's-1',
  lockerId: 'l-1',
  lockerNumber: 'M01',
  lockerSize: 'medium',
  lockerName: 'Medium',
  durationMinutes: '150',
  hasPhone: 'false',
};
const read = (values: Record<string, string>) => {
  const map = new Map(Object.entries(values));
  return readPaymentHandoff((key) => map.get(key) ?? null);
};

const without = (key: string): Record<string, string> => Object.fromEntries(Object.entries(base).filter(([name]) => name !== key));

describe('readPaymentHandoff', () => {
  it('reads what the duration page sent', () => {
    expect(read(base)).toEqual({
      selection: { stationId: 's-1', lockerId: 'l-1', lockerNumber: 'M01', lockerSize: 'medium', lockerName: 'Medium' },
      durationMinutes: 150,
      hasPhone: false,
      couponCode: null,
    });
  });
  it('reads a coupon in capital letters, and ignores one that is only spaces', () => {
    expect(read({ ...base, couponCode: ' save70 ' })?.couponCode).toBe('SAVE70');
    expect(read({ ...base, couponCode: '   ' })?.couponCode).toBeNull();
  });
  it('is not a handoff when the locker is missing', () => {
    expect(read(without('lockerId'))).toBeNull();
  });
  it('is not a handoff when it is not known whether a phone is going in', () => {
    expect(read(without('hasPhone'))).toBeNull();
    expect(read({ ...base, hasPhone: 'yes' })).toBeNull();
  });
  it.each(['', '0', '-30', '1.5', '60 ', ' 60', 'abc', '1e3', '0060x', '9999999'])('refuses the length %j', (value) => {
    expect(read({ ...base, durationMinutes: value })).toBeNull();
  });
  it('is not a handoff when the length is missing', () => {
    expect(read(without('durationMinutes'))).toBeNull();
  });
});
