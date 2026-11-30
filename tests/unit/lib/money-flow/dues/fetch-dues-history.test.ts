import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchDuesHistory } from '@/lib/money-flow/dues/fetch-dues-history';
import { fakeApi } from '../test-helpers';
import { rawHistory } from './fixtures';

describe('fetchDuesHistory', () => {
  it('asks for the list with the login token and reads it', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(rawHistory());
    const result = await fetchDuesHistory(api, 'tok');
    expect(get).toHaveBeenCalledWith('/api/v1/wallet/dues/history', 'tok');
    expect(result.dues).toHaveLength(1);
    expect(result.pendingTotalPaise).toBe(2000);
  });

  it('refuses an answer it cannot read', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: {} });
    await expect(fetchDuesHistory(api, 'tok')).rejects.toBeInstanceOf(ApiError);
  });

  it('refuses an empty answer', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(undefined);
    await expect(fetchDuesHistory(api, 'tok')).rejects.toBeInstanceOf(ApiError);
  });
});
