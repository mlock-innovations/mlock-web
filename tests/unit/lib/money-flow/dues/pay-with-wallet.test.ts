import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { payDueWithWallet } from '@/lib/money-flow/dues/pay-with-wallet';
import { fakeApi } from '../test-helpers';

describe('payDueWithWallet', () => {
  it('pays the charge from the wallet and says so', async () => {
    const { api, post } = fakeApi();
    post.mockResolvedValue({ success: true });
    await expect(payDueWithWallet(api, 'tok', 'd1')).resolves.toEqual({ kind: 'paid' });
    expect(post).toHaveBeenCalledWith('/api/v1/wallet/dues/pay', { booking_due_id: 'd1', payment_method: 'wallet' }, 'tok');
  });

  it('passes on the words of a clear no, and says the outcome is known', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(400, 'Not enough balance', null, { code: 'VALIDATION_ERROR' }));
    await expect(payDueWithWallet(api, 'tok', 'd1')).resolves.toMatchObject({
      kind: 'failed',
      failure: { kind: 'server', message: 'Not enough balance', outcomeUnknown: false },
    });
  });

  it('says the outcome is unknown when the connection dropped, because the money may have moved', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(0, 'offline', undefined, { isNetwork: true }));
    await expect(payDueWithWallet(api, 'tok', 'd1')).resolves.toMatchObject({
      kind: 'failed',
      failure: { kind: 'connection-dropped', outcomeUnknown: true },
    });
  });
});
