import { describe, expect, it } from 'vitest';
import {
  formatDateTimeWithSeconds,
  formatLongDate,
  formatTimeWithSeconds,
} from '@/lib/dates/format-detail-dates';

// Noon UTC is the same calendar day (8 November 2026, a Sunday) in every time zone from UTC-11 to UTC+11.
const NOON_UTC = '2026-11-08T12:00:00.000Z';

describe('formatLongDate', () => {
  it('writes the weekday, the day, the month name and the year', () => {
    const text = formatLongDate(NOON_UTC, 'en-IN');
    expect(text).toMatch(/Sunday/);
    expect(text).toMatch(/08/);
    expect(text).toMatch(/November/);
    expect(text).toMatch(/2026/);
  });

  it('writes it in the other language when asked', () => {
    const hindi = formatLongDate(NOON_UTC, 'hi-IN');
    expect(hindi).toMatch(/2026/);
    expect(hindi).not.toBe(formatLongDate(NOON_UTC, 'en-IN'));
  });

  it('shows a dash for a time it cannot read, never "Invalid Date"', () => {
    expect(formatLongDate('not a date', 'en-IN')).toBe('—');
    expect(formatLongDate('', 'en-IN')).toBe('—');
  });

  it('writes Indian English when no language is given', () => {
    expect(formatLongDate(NOON_UTC)).toBe(formatLongDate(NOON_UTC, 'en-IN'));
  });
});

describe('formatTimeWithSeconds', () => {
  it('writes hours, minutes and seconds with am or pm', () => {
    expect(formatTimeWithSeconds(NOON_UTC, 'en-IN')).toMatch(/^\d{1,2}:\d{2}:\d{2}\s?(am|pm)$/i);
  });

  it('keeps the seconds', () => {
    expect(formatTimeWithSeconds('2026-11-08T12:00:45.000Z', 'en-IN')).toMatch(/:45\s?(am|pm)$/i);
  });

  it('shows a dash for a time it cannot read', () => {
    expect(formatTimeWithSeconds('nope', 'en-IN')).toBe('—');
  });

  it('writes a time in the other language too', () => {
    expect(formatTimeWithSeconds(NOON_UTC, 'hi-IN')).toMatch(/\d{1,2}:\d{2}:\d{2}/);
  });
});

describe('formatDateTimeWithSeconds', () => {
  it('writes the short date and the time with seconds together', () => {
    const text = formatDateTimeWithSeconds('2026-11-08T12:00:45.000Z', 'en-IN');
    expect(text).toMatch(/08/);
    expect(text).toMatch(/Nov/);
    expect(text).toMatch(/2026/);
    expect(text).toMatch(/:45\s?(am|pm)/i);
  });

  it('shows a dash for a time it cannot read', () => {
    expect(formatDateTimeWithSeconds('', 'en-IN')).toBe('—');
  });
});
