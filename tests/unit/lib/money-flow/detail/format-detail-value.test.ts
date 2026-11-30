import { describe, expect, it } from 'vitest';
import {
  formatDateTimeWithSeconds,
  formatLongDate,
  formatTimeWithSeconds,
} from '@/lib/dates/format-detail-dates';
import { formatDetailDate } from '@/lib/money-flow/detail/format-detail-value';

const ISO = '2026-11-08T10:15:30.000Z';

describe('formatDetailDate', () => {
  it('writes each style with the matching formatter, in Indian English', () => {
    expect(formatDetailDate({ kind: 'date', iso: ISO, style: 'longDate' }, 'en')).toBe(formatLongDate(ISO, 'en-IN'));
    expect(formatDetailDate({ kind: 'date', iso: ISO, style: 'time' }, 'en')).toBe(formatTimeWithSeconds(ISO, 'en-IN'));
    expect(formatDetailDate({ kind: 'date', iso: ISO, style: 'dateTime' }, 'en')).toBe(
      formatDateTimeWithSeconds(ISO, 'en-IN'),
    );
  });

  it('writes the same styles in Hindi when the app is in Hindi', () => {
    expect(formatDetailDate({ kind: 'date', iso: ISO, style: 'longDate' }, 'hi')).toBe(formatLongDate(ISO, 'hi-IN'));
    expect(formatDetailDate({ kind: 'date', iso: ISO, style: 'time' }, 'hi')).toBe(formatTimeWithSeconds(ISO, 'hi-IN'));
    expect(formatDetailDate({ kind: 'date', iso: ISO, style: 'dateTime' }, 'hi-IN')).toBe(
      formatDateTimeWithSeconds(ISO, 'hi-IN'),
    );
    expect(formatLongDate(ISO, 'hi-IN')).not.toBe(formatLongDate(ISO, 'en-IN'));
  });

  it('uses Indian English for any language it does not know', () => {
    expect(formatDetailDate({ kind: 'date', iso: ISO, style: 'longDate' }, 'fr')).toBe(formatLongDate(ISO, 'en-IN'));
  });

  it('shows a dash for a time it cannot read, never "Invalid Date"', () => {
    for (const style of ['longDate', 'time', 'dateTime'] as const) {
      expect(formatDetailDate({ kind: 'date', iso: 'not a date', style }, 'en')).toBe('—');
    }
  });
});
