import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchWalletBalance } from '@/lib/money-flow/wallet/fetch-balance';
import { fakeApi } from '../test-helpers';

describe('fetchWalletBalance', () => {
  it('asks for the balance with the login token and reads it', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { balance_paise: 7000, is_locked: false, updated_at: 'x' } });
    await expect(fetchWalletBalance(api, 'tok')).resolves.toMatchObject({ balancePaise: 7000 });
    expect(get).toHaveBeenCalledWith('/api/v1/wallet/balance', 'tok');
  });

  it('refuses an answer it cannot read', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: {} });
    await expect(fetchWalletBalance(api, 'tok')).rejects.toBeInstanceOf(ApiError);
  });

  it('refuses an empty answer', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(null);
    await expect(fetchWalletBalance(api, 'tok')).rejects.toBeInstanceOf(ApiError);
  });

  it('lets a failed request through to the caller', async () => {
    const { api, get } = fakeApi();
    const failure = new ApiError(0, 'offline', undefined, { isNetwork: true });
    get.mockRejectedValue(failure);
    await expect(fetchWalletBalance(api, 'tok')).rejects.toBe(failure);
  });
});
