import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import {
  fetchNotificationsPage,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/notifications/api';

const row = { id: 'n1', title: 'Hello', body: 'World', reference_type: 'booking', read_at: null, created_at: '2026-11-05T10:00:00Z' };

function fakeApi() {
  return { get: vi.fn(), post: vi.fn() };
}

describe('fetchNotificationsPage', () => {
  it('asks for 20 at the given place, with the login token, and returns the checked page', async () => {
    const api = fakeApi();
    api.get.mockResolvedValue({ success: true, data: { notifications: [row], limit: 20, offset: 40 } });
    const page = await fetchNotificationsPage(api, 'tok', 40);
    expect(api.get).toHaveBeenCalledWith('/api/v1/notifications?limit=20&offset=40', 'tok');
    expect(page.items.map((item) => item.id)).toEqual(['n1']);
    expect(page.nextOffset).toBeNull();
  });

  it('can ask for a different page size', async () => {
    const api = fakeApi();
    api.get.mockResolvedValue({ success: true, data: { notifications: [], limit: 5, offset: 0 } });
    await fetchNotificationsPage(api, 'tok', 0, 5);
    expect(api.get).toHaveBeenCalledWith('/api/v1/notifications?limit=5&offset=0', 'tok');
  });

  it('refuses an answer it cannot read', async () => {
    const api = fakeApi();
    api.get.mockResolvedValue({ success: true, data: { notifications: 'nope', limit: 20, offset: 0 } });
    await expect(fetchNotificationsPage(api, 'tok', 0)).rejects.toBeInstanceOf(ApiError);
  });

  it('refuses a missing answer instead of crashing', async () => {
    const api = fakeApi();
    api.get.mockResolvedValue(undefined);
    await expect(fetchNotificationsPage(api, 'tok', 0)).rejects.toBeInstanceOf(ApiError);
  });

  it('lets a failed request through for the screen to deal with', async () => {
    const api = fakeApi();
    api.get.mockRejectedValue(new Error('offline'));
    await expect(fetchNotificationsPage(api, 'tok', 0)).rejects.toThrow('offline');
  });
});

describe('fetchUnreadCount', () => {
  it('returns how many are unread', async () => {
    const api = fakeApi();
    api.get.mockResolvedValue({ success: true, data: { count: 4 } });
    await expect(fetchUnreadCount(api, 'tok')).resolves.toBe(4);
    expect(api.get).toHaveBeenCalledWith('/api/v1/notifications/unread-count', 'tok');
  });

  it('refuses a count it cannot read, so a wrong badge is never shown', async () => {
    const api = fakeApi();
    api.get.mockResolvedValue({ success: true, data: { count: '4' } });
    await expect(fetchUnreadCount(api, 'tok')).rejects.toBeInstanceOf(ApiError);
  });
});

describe('markNotificationRead', () => {
  it('marks one notification as read, with the login token', async () => {
    const api = fakeApi();
    api.post.mockResolvedValue({ success: true, data: { message: 'Marked as read' } });
    await markNotificationRead(api, 'tok', 'n1');
    expect(api.post).toHaveBeenCalledWith('/api/v1/notifications/n1/read', {}, 'tok');
  });

  it('puts the id in the address safely, so an odd id cannot change which address is called', async () => {
    const api = fakeApi();
    api.post.mockResolvedValue({ success: true, data: {} });
    await markNotificationRead(api, 'tok', 'a/b?c');
    expect(api.post).toHaveBeenCalledWith('/api/v1/notifications/a%2Fb%3Fc/read', {}, 'tok');
  });

  it('lets a failed request through for the screen to deal with', async () => {
    const api = fakeApi();
    api.post.mockRejectedValue(new Error('offline'));
    await expect(markNotificationRead(api, 'tok', 'n1')).rejects.toThrow('offline');
  });
});

describe('markAllNotificationsRead', () => {
  it('marks every notification as read', async () => {
    const api = fakeApi();
    api.post.mockResolvedValue({ success: true, data: { message: 'All marked as read' } });
    await markAllNotificationsRead(api, 'tok');
    expect(api.post).toHaveBeenCalledWith('/api/v1/notifications/read-all', {}, 'tok');
  });
});
