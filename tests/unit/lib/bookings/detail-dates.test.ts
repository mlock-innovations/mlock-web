import { describe, expect, it } from 'vitest';
import { detailDate, detailDateTime, detailLocale } from '@/lib/bookings/detail-dates';

const NOON = '2026-11-03T06:30:00.000Z';

describe('detailLocale', () => {
  it('uses the Hindi way of writing dates when the app is in Hindi, otherwise the Indian English one', () => {
    expect(detailLocale('hi')).toBe('hi-IN');
    expect(detailLocale('hi-IN')).toBe('hi-IN');
    expect(detailLocale('en')).toBe('en-IN');
    expect(detailLocale('en-US')).toBe('en-IN');
    expect(detailLocale('')).toBe('en-IN');
  });
});

describe('detailDate', () => {
  it('writes day, month and year', () => {
    const text = detailDate(NOON, 'en-IN');
    expect(text).toContain('2026');
    expect(text).toContain('Nov');
  });

  it('is nothing when there is no time or it cannot be read, never "Invalid Date"', () => {
    expect(detailDate(null, 'en-IN')).toBeNull();
    expect(detailDate('', 'en-IN')).toBeNull();
    expect(detailDate('never', 'en-IN')).toBeNull();
  });
});

describe('detailDateTime', () => {
  it('writes the date and the time of day', () => {
    const text = detailDateTime(NOON, 'en-IN');
    expect(text).toContain('2026');
    expect(text).toContain('Nov');
    expect(text).toMatch(/\d{1,2}:\d{2}/);
  });

  it('is nothing when there is no time or it cannot be read', () => {
    expect(detailDateTime(null, 'en-IN')).toBeNull();
    expect(detailDateTime('never', 'hi-IN')).toBeNull();
  });
});
