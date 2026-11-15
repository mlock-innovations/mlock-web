import { describe, expect, it } from 'vitest';
import { detailDate } from '@/lib/bookings/detail-dates';
import { relativeTimeText } from '@/lib/notifications/relative-text';

// A stand-in for the real translate function: it just reports which key it was asked for, and the number.
const t = (key: string, options?: { n: number }): string => (options ? `${key}:${options.n}` : key);

describe('relativeTimeText', () => {
  it('says "just now" for something that just happened', () => {
    expect(relativeTimeText({ kind: 'just-now' }, t, 'en-IN')).toBe('notifications.time.justNow');
  });

  it('gives the number of minutes, hours and days', () => {
    expect(relativeTimeText({ kind: 'minutes', n: 5 }, t, 'en-IN')).toBe('notifications.time.minutes:5');
    expect(relativeTimeText({ kind: 'hours', n: 3 }, t, 'en-IN')).toBe('notifications.time.hours:3');
    expect(relativeTimeText({ kind: 'days', n: 6 }, t, 'en-IN')).toBe('notifications.time.days:6');
  });

  it('writes a date from a week on, in the language asked for', () => {
    const iso = '2026-10-20T10:00:00Z';
    expect(relativeTimeText({ kind: 'date', iso }, t, 'en-IN')).toBe(detailDate(iso, 'en-IN'));
    expect(relativeTimeText({ kind: 'date', iso }, t, 'hi-IN')).toBe(detailDate(iso, 'hi-IN'));
    expect(relativeTimeText({ kind: 'date', iso }, t, 'en-IN')).not.toBe('');
  });

  it('shows nothing rather than a wrong time when the time cannot be read', () => {
    expect(relativeTimeText({ kind: 'unknown' }, t, 'en-IN')).toBe('');
    expect(relativeTimeText({ kind: 'date', iso: 'not-a-date' }, t, 'en-IN')).toBe('');
  });
});
