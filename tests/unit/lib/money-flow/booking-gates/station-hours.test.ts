import { describe, expect, it } from 'vitest';
import { isOpenNow } from '@/lib/money-flow/booking-gates/station-hours';

/** Monday 2 November 2026 and Sunday 8 November 2026, at the given time, in the machine's own time zone. */
const monday = (hour: number, minute = 0) => new Date(2026, 10, 2, hour, minute);
const sunday = (hour: number, minute = 0) => new Date(2026, 10, 8, hour, minute);
const hours = { monday: { open: '09:00', close: '21:00' }, sunday: { open: '10:00', close: '18:00' } };

describe('isOpenNow', () => {
  it('is open inside the hours', () => {
    expect(isOpenNow(hours, monday(15))).toBe(true);
  });

  it('is open at the opening minute and at the closing minute', () => {
    expect(isOpenNow(hours, monday(9, 0))).toBe(true);
    expect(isOpenNow(hours, monday(21, 0))).toBe(true);
  });

  it('is closed before opening and after closing', () => {
    expect(isOpenNow(hours, monday(8, 59))).toBe(false);
    expect(isOpenNow(hours, monday(21, 1))).toBe(false);
  });

  it('reads Sunday as the last day of the week', () => {
    expect(isOpenNow(hours, sunday(12))).toBe(true);
    expect(isOpenNow(hours, sunday(9))).toBe(false);
  });

  it('is closed on a day that is missing', () => {
    expect(isOpenNow({ tuesday: { open: '09:00', close: '21:00' } }, monday(15))).toBe(false);
  });

  it('is closed on a day marked closed, even with real times', () => {
    expect(isOpenNow({ monday: { open: '09:00', close: '21:00', closed: true } }, monday(15))).toBe(false);
  });

  it('is open from the opening time all day when closing at 23:59', () => {
    const allDay = { monday: { open: '06:00', close: '23:59' } };
    expect(isOpenNow(allDay, monday(5, 59))).toBe(false);
    expect(isOpenNow(allDay, monday(6, 0))).toBe(true);
    expect(isOpenNow(allDay, monday(23, 59))).toBe(true);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'monday'],
    ['a list', []],
    ['a day with no times', { monday: {} }],
    ['times that are not text', { monday: { open: 9, close: 21 } }],
    ['times that are not times', { monday: { open: 'soon', close: 'late' } }],
    ['a time with no minutes', { monday: { open: '09', close: '21' } }],
    ['a day that is not an object', { monday: 'open' }],
  ])('is closed, never a crash, for %s', (_label, value) => {
    expect(isOpenNow(value, monday(15))).toBe(false);
  });
});
