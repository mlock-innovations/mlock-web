import { describe, expect, it } from 'vitest';
import { readWeeklyHours } from '@/lib/stations/weekly-hours';

const monday = new Date(2026, 10, 2, 12);
const sunday = new Date(2026, 10, 8, 12);
const hours = {
  monday: { open: '09:00', close: '21:00' },
  tuesday: { closed: true, open: '09:00', close: '21:00' },
  wednesday: { open: '00:00', close: '23:59' },
  sunday: { open: '10:00', close: '18:00' },
};

describe('readWeeklyHours', () => {
  it('has seven days, Monday first', () => {
    const rows = readWeeklyHours(hours, monday);
    expect(rows).toHaveLength(7);
    expect(rows.map((r) => r.short)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(rows.map((r) => r.day)).toEqual(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
  });

  it('writes the hours of an open day', () => {
    const rows = readWeeklyHours(hours, monday);
    expect(rows[0]?.hours).toBe('09:00 – 21:00');
    expect(rows[2]?.hours).toBe('00:00 – 23:59');
    expect(rows[6]?.hours).toBe('10:00 – 18:00');
  });

  it('shows a day marked closed as closed, even though it has times', () => {
    expect(readWeeklyHours(hours, monday)[1]?.hours).toBeNull();
  });

  it('shows a day that is missing as closed', () => {
    expect(readWeeklyHours(hours, monday)[3]?.hours).toBeNull();
  });

  it.each([
    ['no open time', { close: '21:00' }],
    ['no close time', { open: '09:00' }],
    ['empty times', { open: '', close: '' }],
    ['times that are numbers', { open: 9, close: 21 }],
    ['an entry that is text', 'open'],
    ['an entry that is null', null],
  ])('shows a day with %s as closed', (_l, entry) => {
    expect(readWeeklyHours({ monday: entry }, monday)[0]?.hours).toBeNull();
  });

  it.each([['nothing', undefined], ['null', null], ['text', 'x'], ['a list', []], ['a number', 5]])(
    'shows every day closed when the hours are %s',
    (_l, value) => {
      expect(readWeeklyHours(value, monday).every((r) => r.hours === null)).toBe(true);
    },
  );

  it('marks exactly one day as today', () => {
    expect(readWeeklyHours(hours, monday).filter((r) => r.isToday).map((r) => r.short)).toEqual(['Mon']);
  });

  it('marks Sunday as today on a Sunday, the last row', () => {
    const rows = readWeeklyHours(hours, sunday);
    expect(rows.filter((r) => r.isToday).map((r) => r.short)).toEqual(['Sun']);
    expect(rows[6]?.isToday).toBe(true);
  });

  it('marks each weekday correctly across a whole week', () => {
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    names.forEach((name, offset) => {
      const date = new Date(2026, 10, 2 + offset, 12);
      expect(readWeeklyHours(hours, date).find((r) => r.isToday)?.short).toBe(name);
    });
  });

  it('uses the current day when no date is given', () => {
    expect(readWeeklyHours(hours).filter((r) => r.isToday)).toHaveLength(1);
  });
});
