import { describe, expect, it } from 'vitest';
import { relativeTime } from '@/lib/notifications/relative-time';

const NOW = new Date('2026-11-05T12:00:00Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ago = (ms: number): string => new Date(NOW.getTime() - ms).toISOString();

describe('relativeTime', () => {
  it('says "just now" for under a minute, including right now', () => {
    expect(relativeTime(ago(0), NOW)).toEqual({ kind: 'just-now' });
    expect(relativeTime(ago(59_000), NOW)).toEqual({ kind: 'just-now' });
  });

  it('treats a time slightly in the future as "just now", never a negative number', () => {
    expect(relativeTime(ago(-5 * MINUTE), NOW)).toEqual({ kind: 'just-now' });
  });

  it('counts whole minutes under an hour', () => {
    expect(relativeTime(ago(MINUTE), NOW)).toEqual({ kind: 'minutes', n: 1 });
    expect(relativeTime(ago(59 * MINUTE + 59_000), NOW)).toEqual({ kind: 'minutes', n: 59 });
  });

  it('counts whole hours under a day', () => {
    expect(relativeTime(ago(HOUR), NOW)).toEqual({ kind: 'hours', n: 1 });
    expect(relativeTime(ago(23 * HOUR + 59 * MINUTE), NOW)).toEqual({ kind: 'hours', n: 23 });
  });

  it('counts whole days under a week', () => {
    expect(relativeTime(ago(DAY), NOW)).toEqual({ kind: 'days', n: 1 });
    expect(relativeTime(ago(6 * DAY + 23 * HOUR), NOW)).toEqual({ kind: 'days', n: 6 });
  });

  it('gives the time itself, for a date to be written, from a week on', () => {
    const iso = ago(7 * DAY);
    expect(relativeTime(iso, NOW)).toEqual({ kind: 'date', iso });
    const older = ago(90 * DAY);
    expect(relativeTime(older, NOW)).toEqual({ kind: 'date', iso: older });
  });

  it('says "unknown" for a time it cannot read, instead of printing nonsense', () => {
    expect(relativeTime('not-a-date', NOW)).toEqual({ kind: 'unknown' });
    expect(relativeTime('', NOW)).toEqual({ kind: 'unknown' });
  });
});
