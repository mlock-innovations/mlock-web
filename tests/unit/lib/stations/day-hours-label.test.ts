import { describe, expect, it } from 'vitest';
import { ALL_DAY_RANGE, dayHoursLabel } from '@/lib/stations/day-hours-label';
import { readWeeklyHours } from '@/lib/stations/weekly-hours';

describe('dayHoursLabel', () => {
  it('is closed when there are no hours', () => {
    expect(dayHoursLabel(null)).toEqual({ kind: 'closed' });
  });
  it('is all day for midnight to 23:59', () => {
    expect(dayHoursLabel('00:00 – 23:59')).toEqual({ kind: 'all-day' });
  });
  it('shows other hours as written', () => {
    expect(dayHoursLabel('09:00 – 21:00')).toEqual({ kind: 'range', text: '09:00 – 21:00' });
  });
  it('is not fooled by a day that merely ends at 23:59', () => {
    expect(dayHoursLabel('06:00 – 23:59')).toEqual({ kind: 'range', text: '06:00 – 23:59' });
  });
  it('matches the way readWeeklyHours writes a day open all day', () => {
    const monday = readWeeklyHours({ monday: { open: '00:00', close: '23:59' } }, new Date(2026, 10, 2, 12))[0];
    expect(monday?.hours).toBe(ALL_DAY_RANGE);
    expect(dayHoursLabel(monday?.hours ?? null)).toEqual({ kind: 'all-day' });
  });
});
