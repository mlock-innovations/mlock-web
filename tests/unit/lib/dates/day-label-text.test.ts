import { describe, expect, it } from 'vitest';
import { ENGLISH_DAY_TEXT, dayLabel } from '@/lib/dates/day-label';
import type { DayText } from '@/lib/dates/day-label';

const HINDI: DayText = {
  today: 'आज',
  yesterday: 'कल',
  lastWeek: 'पिछला सप्ताह',
  earlierThisMonth: 'इस महीने पहले',
  lastMonth: 'पिछला महीना',
  earlier: 'पहले',
  locale: 'hi-IN',
};

const NOW = new Date(2026, 10, 2, 12, 0, 0);
const LATE_IN_MONTH = new Date(2026, 10, 20, 12, 0, 0);

function at(year: number, monthIndex: number, day: number): Date {
  return new Date(year, monthIndex, day, 9, 0, 0);
}

describe('dayLabel with the words of another language', () => {
  it('uses the given word for today', () => {
    expect(dayLabel(at(2026, 10, 2).toISOString(), NOW, HINDI)).toBe('आज');
  });

  it('uses the given word for yesterday', () => {
    expect(dayLabel(at(2026, 10, 1).toISOString(), NOW, HINDI)).toBe('कल');
  });

  it('writes a weekday heading in the given date language, not in English', () => {
    const date = at(2026, 9, 30);
    const label = dayLabel(date.toISOString(), NOW, HINDI);
    expect(label).toBe(date.toLocaleDateString('hi-IN', { weekday: 'short', day: 'numeric', month: 'short' }));
    expect(label).not.toBe(dayLabel(date.toISOString(), NOW));
  });

  it('uses the given word for last week', () => {
    expect(dayLabel(at(2026, 9, 26).toISOString(), NOW, HINDI)).toBe('पिछला सप्ताह');
  });

  it('uses the given word for earlier this month', () => {
    expect(dayLabel(at(2026, 10, 5).toISOString(), LATE_IN_MONTH, HINDI)).toBe('इस महीने पहले');
  });

  it('uses the given word for last month', () => {
    expect(dayLabel(at(2026, 9, 19).toISOString(), NOW, HINDI)).toBe('पिछला महीना');
  });

  it('writes a month heading in the given date language', () => {
    const date = at(2026, 8, 10);
    const label = dayLabel(date.toISOString(), NOW, HINDI);
    expect(label).toBe(date.toLocaleDateString('hi-IN', { month: 'long' }));
    expect(label).not.toBe('September');
  });

  it('adds the year to a month heading from an earlier year, in the given date language', () => {
    const date = at(2025, 11, 5);
    expect(dayLabel(date.toISOString(), NOW, HINDI)).toBe(
      date.toLocaleDateString('hi-IN', { month: 'long', year: 'numeric' }),
    );
  });

  it('uses the given word for a time that cannot be read', () => {
    expect(dayLabel('not a date', NOW, HINDI)).toBe('पहले');
  });

  it('is the same as before when no words are given', () => {
    const date = at(2026, 9, 30).toISOString();
    expect(dayLabel(date, NOW)).toBe(dayLabel(date, NOW, ENGLISH_DAY_TEXT));
    expect(dayLabel(at(2026, 10, 2).toISOString(), NOW)).toBe('Today');
  });
});
