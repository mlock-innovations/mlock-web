import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({ api: { get: vi.fn() } }));
vi.mock('@/lib/useAuth', () => ({ useAuth: vi.fn() }));

import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { useActiveBooking } from '@/lib/use-active-booking';
import { useAuth } from '@/lib/useAuth';

const RAW = {
  id: 'b1',
  invoice_number: 'INV-1',
  status: 'active',
  scheduled_end: '2099-01-01T03:00:00.000Z',
  actual_start: '2099-01-01T00:00:00.000Z',
  duration_minutes: 60,
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  vi.mocked(useAuth).mockReturnValue({ token: 'token-1', userId: 'u1', ready: true });
  vi.mocked(api.get).mockReset();
});

afterEach(cleanup);

describe('useActiveBooking', () => {
  it('loads the active booking and exposes its reference', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: RAW } as never);
    const { result } = renderHook(() => useActiveBooking(), { wrapper });
    await waitFor(() => expect(result.current.booking?.reference).toBe('INV-1'));
    expect(vi.mocked(api.get)).toHaveBeenCalledWith('/api/v1/bookings/active', 'token-1');
    expect(typeof result.current.remainingSeconds).toBe('number');
  });

  it('treats a booking that is still pending payment as no booking', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { ...RAW, status: 'pending' } } as never);
    const { result } = renderHook(() => useActiveBooking(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.booking).toBeNull();
    expect(result.current.remainingSeconds).toBeNull();
  });

  it('treats a 404 as no booking', async () => {
    vi.mocked(api.get).mockRejectedValue(new ApiError(404, 'Not found'));
    const { result } = renderHook(() => useActiveBooking(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.booking).toBeNull();
  });

  it('shows no banner when the request fails for any other reason', async () => {
    vi.mocked(api.get).mockRejectedValue(new ApiError(500, 'Server problem'));
    const { result } = renderHook(() => useActiveBooking(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.booking).toBeNull();
  });

  it('does not ask the server while disabled', async () => {
    renderHook(() => useActiveBooking(false), { wrapper });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(vi.mocked(api.get)).not.toHaveBeenCalled();
  });

  it('does not ask the server before the sign-in is ready', async () => {
    vi.mocked(useAuth).mockReturnValue({ token: null, userId: null, ready: false });
    renderHook(() => useActiveBooking(), { wrapper });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(vi.mocked(api.get)).not.toHaveBeenCalled();
  });
});
