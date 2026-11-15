import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { MONEY_QUERY_KEYS, refreshMoneyQueries } from '@/lib/money-flow/query-keys';
import { WALLET_BALANCE_QUERY_KEY } from '@/lib/money-flow/wallet/query-key';

describe('WALLET_BALANCE_QUERY_KEY', () => {
  it('is the wallet-balance name plus "parsed"', () => {
    expect(WALLET_BALANCE_QUERY_KEY).toEqual(['wallet-balance', 'parsed']);
  });

  it('is not the same cache entry as older pages that keep the balance as the server sent it', () => {
    const client = new QueryClient();
    client.setQueryData(MONEY_QUERY_KEYS.walletBalance, { balance_paise: 5 });
    expect(client.getQueryData(WALLET_BALANCE_QUERY_KEY)).toBeUndefined();
  });

  it('is refreshed whenever money data is refreshed, so a balance is never left old after money moves', async () => {
    const client = new QueryClient();
    client.setQueryData(WALLET_BALANCE_QUERY_KEY, { balancePaise: 5 });
    await refreshMoneyQueries(client);
    expect(client.getQueryState(WALLET_BALANCE_QUERY_KEY)?.isInvalidated).toBe(true);
  });
});
