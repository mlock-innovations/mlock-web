import { describe, expect, it } from 'vitest';
import { nextTransactionsPage } from '@/lib/money-flow/history/next-page';

describe('nextTransactionsPage', () => {
  it.each([
    [{ total: 57, limit: 20, page: 1 }, 2],
    [{ total: 57, limit: 20, page: 2 }, 3],
    [{ total: 57, limit: 20, page: 3 }, undefined],
    [{ total: 40, limit: 20, page: 2 }, undefined],
    [{ total: 41, limit: 20, page: 2 }, 3],
    [{ total: 0, limit: 20, page: 1 }, undefined],
    [{ total: 5, limit: 20, page: 1 }, undefined],
  ])('%j -> %j', (last, expected) => {
    expect(nextTransactionsPage(last)).toBe(expected);
  });
});
