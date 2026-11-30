import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { payOvertimeWithWallet } from '@/lib/money-flow/overtime/pay-overtime-wallet';
import { fakeApi } from '../test-helpers';

const SHOWN = 260;

describe('payOvertimeWithWallet', () => {
  it('asks the server to take the overtime from the wallet, naming the amount the person was shown', async () => {
    const { api, post } = fakeApi();
    post.mockResolvedValue({ success: true, data: { booking_id: 'b-1', payment_method: 'wallet' } });
    await expect(payOvertimeWithWallet(api, 'tok', 'b-1', SHOWN)).resolves.toEqual({ kind: 'paid' });
    expect(post).toHaveBeenCalledWith('/api/v1/bookings/b-1/overtime-payment', { paymentMethod: 'wallet', expectedAmountPaise: SHOWN }, 'tok');
  });

  it.each([
    ['no answer', undefined],
    ['success false', { success: false }],
    ['an answer with no success', { data: {} }],
    ['text', 'ok'],
  ])('is not paid after %s, and the outcome is unknown', async (_label, answer) => {
    const { api, post } = fakeApi();
    post.mockResolvedValue(answer);
    const outcome = await payOvertimeWithWallet(api, 'tok', 'b-1', SHOWN);
    expect(outcome.kind === 'failed' && outcome.failure.outcomeUnknown).toBe(true);
  });

  it('says the balance is too low, by the error code', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(402, 'Not enough', null, { code: 'INSUFFICIENT_BALANCE' }));
    await expect(payOvertimeWithWallet(api, 'tok', 'b-1', SHOWN)).resolves.toEqual({ kind: 'insufficient-balance' });
  });

  it('says the amount changed, with the new amount, when the server refuses because the amount is no longer the one shown', async () => {
    const { api, post } = fakeApi();
    const body = { success: false, error: { code: 'OVERTIME_AMOUNT_CHANGED', message: 'changed', details: { overtime_amount_paise: 280 } } };
    post.mockRejectedValue(new ApiError(409, 'changed', body, { code: 'OVERTIME_AMOUNT_CHANGED' }));
    await expect(payOvertimeWithWallet(api, 'tok', 'b-1', SHOWN)).resolves.toEqual({ kind: 'amount-changed', newAmountPaise: 280 });
  });

  it('treats an amount-changed refusal with no readable amount as an ordinary failure, never as a new amount', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(409, 'changed', null, { code: 'OVERTIME_AMOUNT_CHANGED' }));
    const outcome = await payOvertimeWithWallet(api, 'tok', 'b-1', SHOWN);
    expect(outcome.kind).toBe('failed');
  });

  it('reports another refusal with its words', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(409, 'Already paid', null, { code: 'CONFLICT' }));
    await expect(payOvertimeWithWallet(api, 'tok', 'b-1', SHOWN)).resolves.toEqual({
      kind: 'failed',
      failure: { kind: 'server', message: 'Already paid', code: 'CONFLICT', outcomeUnknown: false },
    });
  });

  it('says the outcome is unknown when the connection drops', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(0, 'offline', undefined, { isNetwork: true }));
    const outcome = await payOvertimeWithWallet(api, 'tok', 'b-1', SHOWN);
    expect(outcome.kind === 'failed' && outcome.failure.kind).toBe('connection-dropped');
  });
});
