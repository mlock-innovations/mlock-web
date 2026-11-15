import { ApiError } from '@/lib/api-error';
import {
  invalidResponse,
  isRecord,
  readNullableText,
  readRequiredText,
  readText,
  readWholeNumber,
} from '@/lib/money-flow/read-helpers';
import type { AppNotification, NotificationsPage } from './types';

function parseNotification(raw: unknown): AppNotification {
  if (!isRecord(raw)) throw invalidResponse();
  return {
    id: readRequiredText(raw['id']),
    title: readText(raw['title']),
    body: readText(raw['body']),
    referenceType: readNullableText(raw['reference_type']),
    readAt: readNullableText(raw['read_at']),
    createdAt: readRequiredText(raw['created_at']),
  };
}

/** A row that cannot be read is left out; it must not hide the rest of the inbox. */
function parseReadableRows(rows: readonly unknown[]): AppNotification[] {
  const items: AppNotification[] = [];
  for (const row of rows) {
    try {
      items.push(parseNotification(row));
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }
  return items;
}

/**
 * Reads one page of the inbox. Notifications carry no money, so a row we cannot read is skipped instead of
 * refusing the page. The page itself (a list, a sensible limit and offset) must be readable. The server does
 * not say whether there is more, so, like the phone app, a full page means ask for the next one. That is
 * decided from the rows the server SENT, not the rows kept, so a skipped row can never end the list early.
 */
export function parseNotificationsPage(data: unknown): NotificationsPage {
  if (!isRecord(data)) throw invalidResponse();
  const rows = data['notifications'];
  if (!Array.isArray(rows)) throw invalidResponse();
  const limit = readWholeNumber(data['limit'], 1);
  const offset = readWholeNumber(data['offset'], 0);
  return {
    items: parseReadableRows(rows),
    nextOffset: rows.length === limit ? offset + limit : null,
  };
}

/** Reads how many notifications are unread. Anything but a whole number refuses, so a wrong badge is never shown. */
export function parseUnreadCount(data: unknown): number {
  if (!isRecord(data)) throw invalidResponse();
  return readWholeNumber(data['count'], 0);
}
