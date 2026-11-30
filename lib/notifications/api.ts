import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '@/lib/money-flow/types';
import { parseNotificationsPage, parseUnreadCount } from './parse-notifications';
import type { NotificationsPage } from './types';

/** How many notifications are asked for at a time (same as the phone app). */
export const NOTIFICATIONS_PAGE_SIZE = 20;

/** One page of the inbox, newest first. Throws if the answer cannot be read. */
export async function fetchNotificationsPage(
  api: Pick<Api, 'get'>,
  token: string,
  offset: number,
  limit: number = NOTIFICATIONS_PAGE_SIZE,
): Promise<NotificationsPage> {
  const response = await api.get<ApiEnvelope<unknown>>(`/api/v1/notifications?limit=${limit}&offset=${offset}`, token);
  return parseNotificationsPage(response?.data);
}

/** How many notifications are unread. Throws if the answer cannot be read. */
export async function fetchUnreadCount(api: Pick<Api, 'get'>, token: string): Promise<number> {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/notifications/unread-count', token);
  return parseUnreadCount(response?.data);
}

/** Marks one notification as read. A failed request is thrown, for the screen to deal with. */
export async function markNotificationRead(api: Pick<Api, 'post'>, token: string, id: string): Promise<void> {
  await api.post(`/api/v1/notifications/${encodeURIComponent(id)}/read`, {}, token);
}

/** Marks every notification as read. A failed request is thrown, for the screen to deal with. */
export async function markAllNotificationsRead(api: Pick<Api, 'post'>, token: string): Promise<void> {
  await api.post('/api/v1/notifications/read-all', {}, token);
}
