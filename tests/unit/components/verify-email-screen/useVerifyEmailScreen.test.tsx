import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useVerifyEmailScreen } from '@/components/verify-email-screen/useVerifyEmailScreen';
import { ApiError } from '@/lib/api-error';
import { fetchEmailProfile, sendEmailCode, verifyEmailCode } from '@/lib/email-verification/api';
import { useAuth } from '@/lib/useAuth';

vi.mock('@/lib/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('@/lib/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('@/lib/email-verification/api', () => ({
  fetchEmailProfile: vi.fn(),
  sendEmailCode: vi.fn(),
  verifyEmailCode: vi.fn(),
}));

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = renderHook(() => useVerifyEmailScreen(), { wrapper });
  return { ...hook, invalidate };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useAuth).mockReturnValue({ token: 'tok', userId: 'u1', ready: true });
  vi.mocked(fetchEmailProfile).mockResolvedValue({ email: 'a@b.com', verified: false });
  vi.mocked(sendEmailCode).mockResolvedValue({ retryAfterSeconds: 45 });
  vi.mocked(verifyEmailCode).mockResolvedValue(undefined);
});

describe('useVerifyEmailScreen: which view to show', () => {
  it('shows loading while the profile is being fetched', () => {
    vi.mocked(fetchEmailProfile).mockReturnValue(new Promise(() => undefined));
    const { result } = setup();
    expect(result.current.view).toBe('loading');
  });

  it('shows the first view when there is an email that is not verified', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('intro'));
    expect(result.current.email).toBe('a@b.com');
  });

  it('shows the done view when the email is already verified', async () => {
    vi.mocked(fetchEmailProfile).mockResolvedValue({ email: 'a@b.com', verified: true });
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('done'));
    expect(result.current.email).toBe('a@b.com');
  });

  it('asks for an email first when the profile has none', async () => {
    vi.mocked(fetchEmailProfile).mockResolvedValue({ email: null, verified: false });
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('no-email'));
    expect(result.current.email).toBeNull();
  });

  it('shows a load failure, and loads again on retry', async () => {
    vi.mocked(fetchEmailProfile).mockRejectedValueOnce(new ApiError(0, 'No connection', undefined, { isNetwork: true }));
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('load-failed'));
    act(() => {
      result.current.retry();
    });
    await waitFor(() => expect(result.current.view).toBe('intro'));
  });
});

describe('useVerifyEmailScreen: loading the profile', () => {
  it('asks with the signed-in token', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('intro'));
    expect(vi.mocked(fetchEmailProfile).mock.calls[0]?.[1]).toBe('tok');
  });

  it('waits until there is a session', () => {
    vi.mocked(useAuth).mockReturnValue({ token: null, userId: null, ready: false });
    const { result } = setup();
    expect(result.current.view).toBe('loading');
    expect(fetchEmailProfile).not.toHaveBeenCalled();
  });
});

describe('useVerifyEmailScreen: the flow', () => {
  it('moves to the code boxes after a code is sent', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('intro'));
    await act(async () => {
      await result.current.sendCode();
    });
    expect(result.current.view).toBe('code');
    expect(result.current.secondsLeft).toBe(45);
  });

  it('shows the done view and refreshes the profile once the right code is typed', async () => {
    const { result, invalidate } = setup();
    await waitFor(() => expect(result.current.view).toBe('intro'));
    await act(async () => {
      await result.current.sendCode();
    });
    await act(async () => {
      await result.current.changeCode('123456');
    });
    expect(result.current.view).toBe('done');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['user-profile'] });
  });
});
