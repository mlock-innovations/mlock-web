import { describe, expect, it } from 'vitest';
import { DUES_HISTORY_QUERY_KEY } from '@/lib/money-flow/dues/query-key';
import { MONEY_QUERY_KEYS, refreshMoneyQueries } from '@/lib/money-flow/query-keys';

describe('DUES_HISTORY_QUERY_KEY', () => {
  it('sits under the phone app’s name but is not the same entry as the raw answer', () => {
    expect(DUES_HISTORY_QUERY_KEY.slice(0, MONEY_QUERY_KEYS.duesHistory.length)).toEqual([...MONEY_QUERY_KEYS.duesHistory]);
    expect(DUES_HISTORY_QUERY_KEY).not.toEqual([...MONEY_QUERY_KEYS.duesHistory]);
  });

  it('is reached when all money data is refreshed', async () => {
    const asked: (readonly unknown[])[] = [];
    await refreshMoneyQueries({
      invalidateQueries: async ({ queryKey }) => {
        asked.push(queryKey);
      },
    });
    const covered = asked.some((key) => key.every((part, index) => DUES_HISTORY_QUERY_KEY[index] === part));
    expect(covered).toBe(true);
  });
});
