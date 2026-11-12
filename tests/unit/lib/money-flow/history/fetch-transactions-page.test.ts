import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchTransactionsPage } from '@/lib/money-flow/history/fetch-transactions-page';
import { fakeApi } from '../test-helpers';
import { rawPage } from './fixtures';

describe('fetchTransactionsPage', () => {
  it('asks for the page the way the phone app does, with the login token', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(rawPage());
    const page = await fetchTransactionsPage(api, 'tok', 2);
    expect(get).toHaveBeenCalledWith('/api/v1/wallet/transactions?limit=20&page=2', 'tok');
    expect(page.transactions).toHaveLength(1);
  });

  it('can ask for a different page size', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(rawPage());
    await fetchTransactionsPage(api, 'tok', 1, 50);
    expect(get).toHaveBeenCalledWith('/api/v1/wallet/transactions?limit=50&page=1', 'tok');
  });

  it.each([[0], [-1], [1.5], [NaN]])('refuses page %j without asking the server', async (page) => {
    const { api, get } = fakeApi();
    await expect(fetchTransactionsPage(api, 'tok', page)).rejects.toBeInstanceOf(RangeError);
    expect(get).not.toHaveBeenCalled();
  });

  it('refuses a page size of 0 without asking the server', async () => {
    const { api, get } = fakeApi();
    await expect(fetchTransactionsPage(api, 'tok', 1, 0)).rejects.toBeInstanceOf(RangeError);
    expect(get).not.toHaveBeenCalled();
  });

  it('refuses an answer it cannot read', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: {} });
    await expect(fetchTransactionsPage(api, 'tok', 1)).rejects.toBeInstanceOf(ApiError);
  });
});
