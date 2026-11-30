import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCheckoutPrefill } from '@/lib/profile/use-checkout-prefill';

const state = vi.hoisted(() => ({
  auth: { token: 'tok' as string | null, ready: true },
  get: vi.fn(),
}));

vi.mock('@/lib/useAuth', () => ({ useAuth: () => state.auth }));
vi.mock('@/lib/api', () => ({ api: { get: state.get } }));

const USER = { userId: 'u1', phoneNumber: '+919876543210', fullName: 'Asha Rao', email: 'asha@example.com' };

function render() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCheckoutPrefill(), { wrapper });
}

beforeEach(() => {
  state.auth = { token: 'tok', ready: true };
  state.get.mockReset();
});

describe('useCheckoutPrefill', () => {
  it('has nothing while the profile is loading, then the prefill', async () => {
    state.get.mockResolvedValue({ success: true, data: { user: USER } });
    const { result } = render();
    expect(result.current).toBeUndefined();
    await waitFor(() =>
      expect(result.current).toEqual({ name: 'Asha Rao', email: 'asha@example.com', contact: '+919876543210' }),
    );
    expect(state.get).toHaveBeenCalledWith('/api/v1/auth/me', 'tok');
  });

  it('stays empty, and never throws, when the profile cannot be loaded', async () => {
    state.get.mockRejectedValue(new Error('offline'));
    const { result } = render();
    await waitFor(() => expect(state.get).toHaveBeenCalledTimes(1));
    expect(result.current).toBeUndefined();
  });

  it('does not ask while nobody is signed in', () => {
    state.auth = { token: null, ready: false };
    const { result } = render();
    expect(result.current).toBeUndefined();
    expect(state.get).not.toHaveBeenCalled();
  });
});
