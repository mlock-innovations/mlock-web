import { describe, expect, it } from 'vitest';
import { buildNotificationRows } from '@/lib/notifications/rows';
import type { AppNotification } from '@/lib/notifications/types';

// Local-time dates, so the tests behave the same in every time zone.
const NOW = new Date(2026, 10, 5, 15, 0);
const at = (day: number, hour: number): string => new Date(2026, 10, day, hour, 0).toISOString();

function item(id: string, createdAt: string): AppNotification {
  return { id, title: `t-${id}`, body: '', referenceType: null, readAt: null, createdAt };
}

const shape = (rows: ReturnType<typeof buildNotificationRows>) =>
  rows.map((row) => (row.kind === 'header' ? `H:${row.label}` : row.item.id));

describe('buildNotificationRows', () => {
  it('gives no rows for no notifications', () => {
    expect(buildNotificationRows([], NOW)).toEqual([]);
  });

  it('puts one heading above each run of notifications from the same day', () => {
    const rows = buildNotificationRows([item('a', at(5, 12)), item('b', at(5, 9)), item('c', at(4, 18))], NOW);
    expect(shape(rows)).toEqual(['H:Today', 'a', 'b', 'H:Yesterday', 'c']);
  });

  it('keeps the order it was given, because the server already sends newest first', () => {
    const rows = buildNotificationRows([item('older', at(4, 10)), item('newer', at(5, 10))], NOW);
    expect(shape(rows)).toEqual(['H:Yesterday', 'older', 'H:Today', 'newer']);
  });

  it('files a notification with an unreadable date under "Earlier"', () => {
    const rows = buildNotificationRows([item('fine', at(5, 10)), item('broken', 'not-a-date')], NOW);
    expect(shape(rows)).toEqual(['H:Today', 'fine', 'H:Earlier', 'broken']);
  });

  it('gives every row its own key, and a notification row keeps its id as the key', () => {
    const rows = buildNotificationRows([item('a', at(5, 12)), item('b', at(4, 12)), item('c', at(3, 12))], NOW);
    const keys = rows.map((row) => row.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(rows.filter((row) => row.kind === 'item').map((row) => row.key)).toEqual(['a', 'b', 'c']);
  });
});
