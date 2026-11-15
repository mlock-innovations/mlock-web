import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { readAmountChanged } from '@/lib/money-flow/overtime/read-amount-changed';

function refusal(amount: unknown, status = 409, code = 'OVERTIME_AMOUNT_CHANGED'): ApiError {
  const body = { success: false, error: { code, message: 'The overtime amount has changed.', details: { overtime_amount_paise: amount } } };
  return new ApiError(status, 'The overtime amount has changed.', body, { code });
}

describe('readAmountChanged', () => {
  it('reads the new amount from the server refusal', () => {
    expect(readAmountChanged(refusal(280))).toEqual({ newAmountPaise: 280 });
  });

  it('is nothing for another status', () => {
    expect(readAmountChanged(refusal(280, 400))).toBeNull();
  });

  it('is nothing for another code', () => {
    expect(readAmountChanged(refusal(280, 409, 'CONFLICT'))).toBeNull();
  });

  it('is nothing when the amount is zero', () => {
    expect(readAmountChanged(refusal(0))).toBeNull();
  });

  it('is nothing when the amount is not a whole number of paise', () => {
    expect(readAmountChanged(refusal(2.5))).toBeNull();
  });

  it('is nothing when the amount is text', () => {
    expect(readAmountChanged(refusal('280'))).toBeNull();
  });

  it('is nothing when the server named no amount', () => {
    const error = new ApiError(409, 'changed', { success: false, error: { code: 'OVERTIME_AMOUNT_CHANGED' } }, { code: 'OVERTIME_AMOUNT_CHANGED' });
    expect(readAmountChanged(error)).toBeNull();
  });

  it('is nothing for an error that is not an ApiError', () => {
    expect(readAmountChanged(new Error('boom'))).toBeNull();
  });
});
