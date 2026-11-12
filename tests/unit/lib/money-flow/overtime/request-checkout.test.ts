import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { requestCheckout } from '@/lib/money-flow/overtime/request-checkout';
import { fakeApi } from '../test-helpers';

describe('requestCheckout', () => {
  it('asks to check out this booking, with the login token and no body', async () => {
    const { api, post } = fakeApi();
    post.mockResolvedValue({ success: true, data: {} });
    await expect(requestCheckout(api, 'tok', 'b-1')).resolves.toEqual({ kind: 'started' });
    expect(post).toHaveBeenCalledWith('/api/v1/bookings/b-1/checkout', undefined, 'tok');
  });

  it('turns a 402 overtime answer into the amount to pay', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(
      new ApiError(402, 'Pay first', { error: { code: 'OVERTIME_PAYMENT_REQUIRED', data: { overtime_amount_paise: 2500 } } }, { code: 'OVERTIME_PAYMENT_REQUIRED' }),
    );
    await expect(requestCheckout(api, 'tok', 'b-1')).resolves.toEqual({ kind: 'overtime-required', overtimeAmountPaise: 2500 });
  });

  it('is a failure, not a payment, when the overtime amount cannot be read', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(402, 'Pay first', { error: { data: {} } }, { code: 'OVERTIME_PAYMENT_REQUIRED' }));
    const outcome = await requestCheckout(api, 'tok', 'b-1');
    expect(outcome.kind).toBe('failed');
  });

  it('reports a server refusal with its words and a known outcome', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(409, 'Booking is not active', null, { code: 'CONFLICT' }));
    await expect(requestCheckout(api, 'tok', 'b-1')).resolves.toEqual({
      kind: 'failed',
      failure: { kind: 'server', message: 'Booking is not active', code: 'CONFLICT', outcomeUnknown: false },
    });
  });

  it('says the outcome is unknown when the connection drops', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(0, 'offline', undefined, { isNetwork: true }));
    const outcome = await requestCheckout(api, 'tok', 'b-1');
    expect(outcome.kind === 'failed' && outcome.failure.outcomeUnknown).toBe(true);
  });

  it('cannot be tricked by an odd booking id', async () => {
    const { api, post } = fakeApi();
    post.mockResolvedValue({ success: true });
    await requestCheckout(api, 'tok', 'a/b?x=1');
    expect(post).toHaveBeenCalledWith('/api/v1/bookings/a%2Fb%3Fx%3D1/checkout', undefined, 'tok');
  });
});
