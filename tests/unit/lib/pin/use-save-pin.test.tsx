import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/lib/api';
import { useSavePin } from '@/lib/pin/use-save-pin';

vi.mock('@/lib/api', () => ({ api: { post: vi.fn() } }));
vi.mock('@/lib/useAuth', () => ({ useAuth: () => ({ token: 'token-1', ready: true }) }));

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useSavePin(), { wrapper });
  return { result, invalidate };
}

beforeEach(() => {
  vi.mocked(api.post).mockReset();
});

describe('useSavePin', () => {
  it('sends the PIN with the sign-in token', async () => {
    vi.mocked(api.post).mockResolvedValue({});
    const { result } = setup();
    await act(async () => {
      await result.current.mutateAsync('123456');
    });
    expect(api.post).toHaveBeenCalledWith('/api/v1/users/me/pin', { pin: '123456' }, 'token-1');
  });

  it('marks the PIN status out of date after a save, so every page asks again', async () => {
    vi.mocked(api.post).mockResolvedValue({});
    const { result, invalidate } = setup();
    await act(async () => {
      await result.current.mutateAsync('123456');
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['pin-status'] });
  });

  it('refreshes nothing, and reports the failure, when the server refuses', async () => {
    const refusal = new Error('refused');
    vi.mocked(api.post).mockRejectedValue(refusal);
    const { result, invalidate } = setup();
    await act(async () => {
      await expect(result.current.mutateAsync('123456')).rejects.toBe(refusal);
    });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('does not call the server for a PIN that is not six digits', async () => {
    const { result } = setup();
    await act(async () => {
      await expect(result.current.mutateAsync('123')).rejects.toThrow();
    });
    expect(api.post).not.toHaveBeenCalled();
  });
});
