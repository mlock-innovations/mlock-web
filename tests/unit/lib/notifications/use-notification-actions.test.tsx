import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useNotificationActions } from '@/lib/notifications/use-notification-actions';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const api = { post: vi.fn() };
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = renderHook(() => useNotificationActions({ api, token: 'tok' }), { wrapper });
  return { invalidate, api, ...hook };
}

describe('useNotificationActions', () => {
  it('marks one notification as read, then refreshes the inbox and the unread count', async () => {
    const { result, api, invalidate } = setup();
    api.post.mockResolvedValue({ success: true, data: {} });

    await act(async () => {
      await result.current.markRead('n1');
    });

    expect(api.post).toHaveBeenCalledWith('/api/v1/notifications/n1/read', {}, 'tok');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['notifications'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['notifications-unread-count'] });
  });

  it('sends one request when the same notification is tapped twice at once', async () => {
    const { result, api } = setup();
    const gate = deferred<unknown>();
    api.post.mockReturnValue(gate.promise);

    let first!: Promise<void>;
    act(() => {
      first = result.current.markRead('n1');
      void result.current.markRead('n1');
    });
    expect(api.post).toHaveBeenCalledTimes(1);

    await act(async () => {
      gate.resolve({ success: true, data: {} });
      await first;
    });
  });

  it('lets two different notifications be marked at the same time', async () => {
    const { result, api } = setup();
    const gate = deferred<unknown>();
    api.post.mockReturnValue(gate.promise);

    let both!: Promise<unknown>;
    act(() => {
      both = Promise.all([result.current.markRead('n1'), result.current.markRead('n2')]);
    });
    expect(api.post).toHaveBeenCalledTimes(2);

    await act(async () => {
      gate.resolve({ success: true, data: {} });
      await both;
    });
  });

  it('allows the same notification to be marked again after the first attempt has finished', async () => {
    const { result, api } = setup();
    api.post.mockResolvedValue({ success: true, data: {} });
    await act(async () => {
      await result.current.markRead('n1');
    });
    await act(async () => {
      await result.current.markRead('n1');
    });
    expect(api.post).toHaveBeenCalledTimes(2);
  });

  it('does not crash when marking fails, and still refreshes so the screen shows the truth', async () => {
    const { result, api, invalidate } = setup();
    api.post.mockRejectedValue(new Error('offline'));

    await act(async () => {
      await expect(result.current.markRead('n1')).resolves.toBeUndefined();
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['notifications'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['notifications-unread-count'] });
  });

  it('marks everything as read, showing that it is working, then refreshes', async () => {
    const { result, api, invalidate } = setup();
    const gate = deferred<unknown>();
    api.post.mockReturnValue(gate.promise);
    expect(result.current.markingAll).toBe(false);

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.markAllRead();
    });
    expect(result.current.markingAll).toBe(true);
    expect(api.post).toHaveBeenCalledWith('/api/v1/notifications/read-all', {}, 'tok');

    await act(async () => {
      gate.resolve({ success: true, data: {} });
      await pending;
    });

    expect(result.current.markingAll).toBe(false);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['notifications'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['notifications-unread-count'] });
  });

  it('sends one request when "Mark all read" is pressed twice at once', async () => {
    const { result, api } = setup();
    const gate = deferred<unknown>();
    api.post.mockReturnValue(gate.promise);

    let first!: Promise<void>;
    act(() => {
      first = result.current.markAllRead();
      void result.current.markAllRead();
    });
    expect(api.post).toHaveBeenCalledTimes(1);

    await act(async () => {
      gate.resolve({ success: true, data: {} });
      await first;
    });
  });

  it('stops showing "working" even when marking everything fails', async () => {
    const { result, api } = setup();
    api.post.mockRejectedValue(new Error('offline'));
    await act(async () => {
      await result.current.markAllRead();
    });
    expect(result.current.markingAll).toBe(false);
  });
});
