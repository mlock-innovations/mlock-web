import { describe, expect, it } from 'vitest';
import { eventMetaLine, lockerTitle } from '@/lib/bookings/display-text';

describe('lockerTitle', () => {
  it('prefers the locker name, then its number', () => {
    expect(lockerTitle({ lockerNumber: '12', displayName: 'A-12', size: 'medium' })).toBe('A-12');
    expect(lockerTitle({ lockerNumber: '12', displayName: '', size: 'medium' })).toBe('12');
  });
  it('is null while the locker is not loaded or has neither, so the screen shows a dash', () => {
    expect(lockerTitle(undefined)).toBeNull();
    expect(lockerTitle({ lockerNumber: '', displayName: '', size: '' })).toBeNull();
  });
});

describe('eventMetaLine', () => {
  const when = '2026-11-03T12:00:00.000Z';

  it('joins date, time and who did it, with underscores shown as spaces', () => {
    const line = eventMetaLine(when, 'door_sensor', 'en-IN');
    expect(line).toMatch(/^\d{2} Nov 2026 · \d{1,2}:\d{2}:\d{2}\s(am|pm|AM|PM) · door sensor$/);
  });

  it('leaves out the date and time of an unreadable timestamp instead of printing "Invalid Date"', () => {
    expect(eventMetaLine('not a date', 'system', 'en-IN')).toBe('system');
    expect(eventMetaLine('', 'user', 'en-IN')).toBe('user');
  });

  it('leaves out an empty "who" without a trailing dot', () => {
    expect(eventMetaLine(when, '', 'en-IN')).toMatch(/^\d{2} Nov 2026 · \d{1,2}:\d{2}:\d{2}\s(am|pm|AM|PM)$/);
  });
});
