import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WALLET_BALANCE_QUERY_KEY } from '@/lib/money-flow/wallet/query-key';
import { useWalletBalance } from '@/lib/money-flow/wallet/use-wallet-balance';

const state = vi.hoisted(() => ({
  auth: { token: 'tok' as string | null, ready: true },
  options: undefined as Record<string, unknown> | undefined,
  fetchBalance: vi.fn(),
  api: { get: vi.fn() },
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: (options: Record<string, unknown>) => {
    state.options = options;
    return { data: undefined };
  },
}));
vi.mock('@/lib/useAuth', () => ({ useAuth: () => state.auth }));
vi.mock('@/lib/api', () => ({ api: state.api }));
vi.mock('@/lib/money-flow/wallet/fetch-balance', () => ({ fetchWalletBalance: state.fetchBalance }));

function optionsOf(refresh?: { refreshMs?: number }): Record<string, unknown> {
  renderHook(() => useWalletBalance(refresh));
  if (state.options === undefined) throw new Error('useQuery was not called');
  return state.options;
}

beforeEach(() => {
  state.auth = { token: 'tok', ready: true };
  state.options = undefined;
  state.fetchBalance.mockReset();
});

describe('useWalletBalance: what it always does', () => {
  it('keeps the balance under its own key, and asks fresh every time a page opens', () => {
    const options = optionsOf();
    expect(options['queryKey']).toBe(WALLET_BALANCE_QUERY_KEY);
    expect(options['staleTime']).toBe(0);
    expect(options['refetchOnMount']).toBe('always');
  });

  it('asks only while someone is signed in', () => {
    expect(optionsOf()['enabled']).toBe(true);
    state.auth = { token: 'tok', ready: false };
    expect(optionsOf()['enabled']).toBe(false);
    state.auth = { token: null, ready: true };
    expect(optionsOf()['enabled']).toBe(false);
  });

  it('reads the balance with the login token', async () => {
    state.fetchBalance.mockResolvedValue({ balancePaise: 7000, isLocked: false, updatedAt: null });
    const queryFn = optionsOf()['queryFn'] as () => Promise<unknown>;
    await expect(queryFn()).resolves.toMatchObject({ balancePaise: 7000 });
    expect(state.fetchBalance).toHaveBeenCalledWith(state.api, 'tok');
  });
});

describe('useWalletBalance: keeping the balance fresh while a page stays open', () => {
  it('does not refresh by itself unless asked to', () => {
    expect(optionsOf()['refetchInterval']).toBe(false);
    expect(optionsOf({})['refetchInterval']).toBe(false);
  });

  it('refreshes on the interval it is asked for', () => {
    expect(optionsOf({ refreshMs: 30_000 })['refetchInterval']).toBe(30_000);
  });

  it('never refreshes while the page is in a background tab', () => {
    expect(optionsOf({ refreshMs: 30_000 })['refetchIntervalInBackground']).toBe(false);
  });
});
