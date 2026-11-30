import { describe, expect, it } from 'vitest';
import { dayLabel, startOfDay } from '@/lib/dates/day-label';

/** Monday 2 November 2026, mid-afternoon, in the machine's own time zone. */
const NOW = new Date(2026, 10, 2, 15, 0);
const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month, day, hour).toISOString();

describe('startOfDay', () => {
  it('is midnight of the same day', () => {
    const start = new Date(startOfDay(new Date(2026, 10, 2, 15, 30)));
    expect([start.getFullYear(), start.getMonth(), start.getDate(), start.getHours(), start.getMinutes()]).toEqual([
      2026, 10, 2, 0, 0,
    ]);
  });
});

describe('dayLabel', () => {
  it('says Today for any time today', () => {
    expect(dayLabel(at(2026, 10, 2, 0), NOW)).toBe('Today');
    expect(dayLabel(at(2026, 10, 2, 23), NOW)).toBe('Today');
  });

  it('says Today for a time ahead of now, rather than a strange heading', () => {
    expect(dayLabel(at(2026, 10, 3), NOW)).toBe('Today');
  });

  it('says Yesterday for yesterday', () => {
    expect(dayLabel(at(2026, 10, 1, 23), NOW)).toBe('Yesterday');
  });

  it('names the weekday for the days before that, up to a week', () => {
    const label = dayLabel(at(2026, 9, 30), NOW);
    expect(label).toMatch(/Fri/);
    expect(label).toMatch(/30/);
    expect(label).toMatch(/Oct/);
    expect(dayLabel(at(2026, 9, 27), NOW)).toMatch(/Tue/);
  });

  it('says Last week from 7 to 13 days ago', () => {
    expect(dayLabel(at(2026, 9, 26), NOW)).toBe('Last week');
    expect(dayLabel(at(2026, 9, 20), NOW)).toBe('Last week');
  });

  it('says Earlier this month for older days of this month', () => {
    const lateInMonth = new Date(2026, 10, 25, 9, 0);
    expect(dayLabel(at(2026, 10, 5), lateInMonth)).toBe('Earlier this month');
  });

  it('says Last month for the month before', () => {
    expect(dayLabel(at(2026, 9, 19), NOW)).toBe('Last month');
  });

  it('names the month for anything older in the same year', () => {
    expect(dayLabel(at(2026, 8, 10), NOW)).toBe('September');
  });

  it('names the month and year for an earlier year', () => {
    expect(dayLabel(at(2025, 11, 5), NOW)).toBe('December 2025');
  });

  it('says Earlier for a time it cannot read', () => {
    expect(dayLabel('not a date', NOW)).toBe('Earlier');
  });
});
