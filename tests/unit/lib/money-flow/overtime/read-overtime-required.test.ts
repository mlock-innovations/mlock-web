import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { readOvertimeRequired } from '@/lib/money-flow/overtime/read-overtime-required';

const body = (amount: unknown) => ({
  success: false,
  error: { code: 'OVERTIME_PAYMENT_REQUIRED', message: 'Pay first', data: { overtime_amount_paise: amount, scheduled_end: '2026-11-02T10:00:00Z' } },
});
const overtimeError = (amount: unknown, status = 402, code = 'OVERTIME_PAYMENT_REQUIRED') =>
  new ApiError(status, 'Pay first', body(amount), { code });

describe('readOvertimeRequired', () => {
  it('reads the amount from a 402 overtime answer', () => {
    expect(readOvertimeRequired(overtimeError(4500))).toEqual({ overtimeAmountPaise: 4500 });
  });

  it.each([
    ['another status', overtimeError(4500, 400)],
    ['another code', overtimeError(4500, 402, 'INSUFFICIENT_BALANCE')],
    ['a plain error', new Error('boom')],
    ['nothing', null],
  ])('is nothing for %s', (_label, error) => {
    expect(readOvertimeRequired(error)).toBeNull();
  });

  it.each([
    ['no amount', undefined],
    ['a zero amount', 0],
    ['a fraction', 45.5],
    ['a negative amount', -100],
    ['an amount as text', '4500'],
  ])('refuses %s, so a made-up amount is never offered for payment', (_label, amount) => {
    expect(readOvertimeRequired(overtimeError(amount))).toBeNull();
  });

  it('refuses a body with no details', () => {
    const noDetails = new ApiError(402, 'x', { success: false, error: { code: 'OVERTIME_PAYMENT_REQUIRED' } }, { code: 'OVERTIME_PAYMENT_REQUIRED' });
    expect(readOvertimeRequired(noDetails)).toBeNull();
    expect(readOvertimeRequired(new ApiError(402, 'x', null, { code: 'OVERTIME_PAYMENT_REQUIRED' }))).toBeNull();
  });
});
