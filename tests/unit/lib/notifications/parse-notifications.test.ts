import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseNotificationsPage, parseUnreadCount } from '@/lib/notifications/parse-notifications';

function rawNotification(overrides: Record<string, unknown> = {}) {
  return {
    id: 'n1',
    title: 'Booking confirmed',
    body: 'Your locker A-12 is ready.',
    channel: 'push',
    reference_id: 'b1',
    reference_type: 'booking',
    metadata: { anything: true },
    read_at: null,
    sent_at: '2026-11-05T10:00:01Z',
    created_at: '2026-11-05T10:00:00Z',
    ...overrides,
  };
}

const page = (notifications: unknown[], limit = 20, offset = 0) => ({ notifications, limit, offset });

describe('parseNotificationsPage', () => {
  it('reads a notification, turning the server’s names into the web’s', () => {
    const result = parseNotificationsPage(page([rawNotification()]));
    expect(result.items).toEqual([
      {
        id: 'n1',
        title: 'Booking confirmed',
        body: 'Your locker A-12 is ready.',
        referenceType: 'booking',
        readAt: null,
        createdAt: '2026-11-05T10:00:00Z',
      },
    ]);
  });

  it('reads the time a notification was read, and a missing type as null', () => {
    const [item] = parseNotificationsPage(page([rawNotification({ read_at: '2026-11-05T11:00:00Z', reference_type: null })])).items;
    expect(item?.readAt).toBe('2026-11-05T11:00:00Z');
    expect(item?.referenceType).toBeNull();
  });

  it('falls back to empty text for a missing title or body instead of refusing the row', () => {
    const [item] = parseNotificationsPage(page([rawNotification({ title: undefined, body: null })])).items;
    expect(item?.title).toBe('');
    expect(item?.body).toBe('');
  });

  it('asks for the next page when the server sent a full page', () => {
    const full = [rawNotification({ id: 'a' }), rawNotification({ id: 'b' })];
    expect(parseNotificationsPage(page(full, 2, 0)).nextOffset).toBe(2);
    expect(parseNotificationsPage(page(full, 2, 4)).nextOffset).toBe(6);
  });

  it('has no next page when the server sent fewer than a full page', () => {
    expect(parseNotificationsPage(page([rawNotification()], 2, 0)).nextOffset).toBeNull();
    expect(parseNotificationsPage(page([], 20, 0)).nextOffset).toBeNull();
  });

  it('skips a row it cannot read, and still counts it for the next page', () => {
    const rows = [rawNotification({ id: 'a' }), rawNotification({ id: undefined }), rawNotification({ id: 'c' })];
    const result = parseNotificationsPage(page(rows, 3, 0));
    expect(result.items.map((item) => item.id)).toEqual(['a', 'c']);
    expect(result.nextOffset).toBe(3);
  });

  it('skips a row that is not an object at all', () => {
    const result = parseNotificationsPage(page([null, 'oops', rawNotification()], 20, 0));
    expect(result.items).toHaveLength(1);
  });

  it('refuses an answer that is not a list of notifications', () => {
    expect(() => parseNotificationsPage(null)).toThrow(ApiError);
    expect(() => parseNotificationsPage({})).toThrow(ApiError);
    expect(() => parseNotificationsPage({ notifications: 'nope', limit: 20, offset: 0 })).toThrow(ApiError);
  });

  it.each([
    ['a missing limit', { notifications: [], offset: 0 }],
    ['a zero limit', { notifications: [], limit: 0, offset: 0 }],
    ['a negative offset', { notifications: [], limit: 20, offset: -1 }],
    ['a text limit', { notifications: [], limit: '20', offset: 0 }],
    ['a fractional offset', { notifications: [], limit: 20, offset: 1.5 }],
  ])('refuses %s', (_name, body) => {
    expect(() => parseNotificationsPage(body)).toThrow(ApiError);
  });
});

describe('parseUnreadCount', () => {
  it('reads the count', () => {
    expect(parseUnreadCount({ count: 3 })).toBe(3);
    expect(parseUnreadCount({ count: 0 })).toBe(0);
  });

  it.each([
    ['missing', {}],
    ['not an object', null],
    ['negative', { count: -1 }],
    ['fractional', { count: 1.5 }],
    ['text', { count: '3' }],
    ['not a number', { count: Number.NaN }],
  ])('refuses a count that is %s, so a wrong badge is never shown', (_name, body) => {
    expect(() => parseUnreadCount(body)).toThrow(ApiError);
  });
});
