import { describe, expect, it } from 'vitest';
import {
  BOOKING_END_BUFFER_MINUTES,
  defaultDuration,
  endTimeLabel,
  formatDuration,
  generateDurationOptions,
  latestEndLabel,
  maxBookableMinutes,
  parseOperatingHours,
  quickPicks,
  resolveSelectedMinutes,
} from '@/lib/money-flow/pricing/duration-options';

/** Monday 2 November 2026, 3 pm, in the machine's own time zone. */
const MONDAY_3PM = new Date(2026, 10, 2, 15, 0);

describe('parseOperatingHours', () => {
  const hours = { monday: { open: '09:00', close: '21:00' } };

  it('reads an object and JSON text the same way', () => {
    expect(parseOperatingHours(hours)).toEqual(hours);
    expect(parseOperatingHours(JSON.stringify(hours))).toEqual(hours);
  });

  it('makes day names lowercase', () => {
    expect(parseOperatingHours({ Monday: { open: '09:00', close: '21:00' } })).toEqual(hours);
  });

  it('leaves out a day that cannot be read, and keeps the rest', () => {
    expect(parseOperatingHours({ monday: { open: '09:00', close: '21:00' }, tuesday: { open: 9 }, wednesday: null })).toEqual(hours);
  });

  it.each([[''], ['not json'], [null], [undefined], [5], [[]], ['[]'], ['null']])('gives no hours for %j', (value) => {
    expect(parseOperatingHours(value)).toEqual({});
  });
});

describe('BOOKING_END_BUFFER_MINUTES', () => {
  it('is the 30 minutes the server keeps free before closing', () => {
    expect(BOOKING_END_BUFFER_MINUTES).toBe(30);
  });
});

describe('maxBookableMinutes', () => {
  const at = (close: string) => ({ monday: { open: '09:00', close } });

  it('counts the minutes from now to the latest end time, which is 30 minutes before closing', () => {
    expect(maxBookableMinutes(at('21:00'), MONDAY_3PM)).toBe(330);
    expect(maxBookableMinutes(at('16:00'), MONDAY_3PM)).toBe(30);
  });

  it('gives the 47 minutes of the evening that went wrong: 8:43 pm, closing at 10 pm', () => {
    const now = new Date(2026, 10, 2, 20, 43);
    expect(maxBookableMinutes(at('22:00'), now)).toBe(47);
    expect(generateDurationOptions(30, 47)).toEqual([30]);
  });

  it('ignores the seconds, like the server, which compares whole minutes', () => {
    expect(maxBookableMinutes(at('22:00'), new Date(2026, 10, 2, 20, 43, 59))).toBe(47);
  });

  it('is 0 when less than the buffer is left, and from the latest end time onwards', () => {
    expect(maxBookableMinutes(at('15:59'), MONDAY_3PM)).toBe(29);
    expect(maxBookableMinutes(at('15:30'), MONDAY_3PM)).toBe(0);
    expect(maxBookableMinutes(at('15:00'), MONDAY_3PM)).toBe(0);
    expect(maxBookableMinutes(at('14:00'), MONDAY_3PM)).toBe(0);
  });

  it('is 1,440 for a station open all day', () => {
    expect(maxBookableMinutes(at('23:59'), MONDAY_3PM)).toBe(1440);
  });

  it('is 0 when the station has no hours for today', () => {
    expect(maxBookableMinutes({ tuesday: { open: '09:00', close: '21:00' } }, MONDAY_3PM)).toBe(0);
    expect(maxBookableMinutes({}, MONDAY_3PM)).toBe(0);
  });

  it.each([[''], ['soon'], ['21'], [':'], ['aa:bb']])('is 0 when the closing time is %j', (close) => {
    expect(maxBookableMinutes(at(close), MONDAY_3PM)).toBe(0);
  });

  it('never offers a length the server would refuse, and never hides one it would accept', () => {
    for (let minute = 9 * 60; minute <= 21 * 60 + 59; minute += 1) {
      const now = new Date(2026, 10, 2, Math.floor(minute / 60), minute % 60);
      const options = generateDurationOptions(30, maxBookableMinutes(at('22:00'), now));
      // The server's rule: the clock time the booking ends, as HH:MM, must not be after 21:30.
      const endsInTime = (minutes: number): boolean => {
        const end = new Date(now.getTime() + minutes * 60_000);
        const hhmm = `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`;
        return hhmm <= '21:30';
      };
      for (const minutes of options) expect(endsInTime(minutes)).toBe(true);
      expect(endsInTime((options[options.length - 1] ?? 0) + 30)).toBe(false);
    }
  });
});

describe('generateDurationOptions', () => {
  it('steps by 30 minutes from the minimum to the maximum', () => {
    expect(generateDurationOptions(30, 150)).toEqual([30, 60, 90, 120, 150]);
  });

  it('starts at the first step that meets the minimum', () => {
    expect(generateDurationOptions(45, 150)).toEqual([60, 90, 120, 150]);
    expect(generateDurationOptions(60, 120)).toEqual([60, 90, 120]);
  });

  it('stops at the maximum even when it is not a step', () => {
    expect(generateDurationOptions(30, 100)).toEqual([30, 60, 90]);
  });

  it('is empty when the maximum is under the first step', () => {
    expect(generateDurationOptions(30, 29)).toEqual([]);
    expect(generateDurationOptions(60, 45)).toEqual([]);
    expect(generateDurationOptions(30, 0)).toEqual([]);
  });

  it('never offers less than 30 minutes, whatever the minimum says', () => {
    expect(generateDurationOptions(0, 90)).toEqual([30, 60, 90]);
    expect(generateDurationOptions(-10, 60)).toEqual([30, 60]);
  });
});

describe('defaultDuration', () => {
  it('starts on one hour when it is on offer', () => {
    expect(defaultDuration([30, 60, 90])).toBe(60);
  });
  it('otherwise starts on the shortest', () => {
    expect(defaultDuration([90, 120])).toBe(90);
    expect(defaultDuration([30])).toBe(30);
  });
  it('is nothing when nothing is on offer', () => {
    expect(defaultDuration([])).toBeNull();
  });
});

describe('resolveSelectedMinutes', () => {
  const options = [30, 60, 90, 120];

  it('keeps a length that is still on offer', () => {
    expect(resolveSelectedMinutes(90, options)).toBe(90);
  });

  it('falls back to the longest shorter length when the choice is no longer offered', () => {
    expect(resolveSelectedMinutes(480, options)).toBe(120);
    expect(resolveSelectedMinutes(100, options)).toBe(90);
  });

  it('falls back to the shortest when the choice is below everything offered', () => {
    expect(resolveSelectedMinutes(30, [60, 90])).toBe(60);
  });

  it('is nothing when nothing is on offer', () => {
    expect(resolveSelectedMinutes(60, [])).toBeNull();
  });
});

describe('quickPicks', () => {
  it('offers 1, 2, 4 and 8 hours, only those on offer', () => {
    expect(quickPicks([30, 60, 90, 120, 240])).toEqual([60, 120, 240]);
    expect(quickPicks([30, 90])).toEqual([]);
    expect(quickPicks(generateDurationOptions(30, 1440))).toEqual([60, 120, 240, 480]);
  });
});

describe('formatDuration', () => {
  it.each([
    [30, '30 min'],
    [45, '45 min'],
    [60, '1 hr'],
    [90, '1.5 hrs'],
    [120, '2 hrs'],
    [150, '2.5 hrs'],
    [480, '8 hrs'],
    [1440, '24 hrs'],
    [75, '1 hr 15 min'],
  ])('%j minutes reads %j', (minutes, text) => {
    expect(formatDuration(minutes)).toBe(text);
  });
});

describe('endTimeLabel', () => {
  it('shows the clock time a booking of that length would end', () => {
    const text = endTimeLabel(90, MONDAY_3PM);
    expect(text).toMatch(/04:30/);
    expect(text).toMatch(/pm/i);
  });
});

describe('latestEndLabel', () => {
  const at = (close: string) => ({ monday: { open: '09:00', close } });

  it('names the latest clock time a booking may end: 30 minutes before closing', () => {
    const text = latestEndLabel(at('22:00'), MONDAY_3PM);
    expect(text).toMatch(/09:30/);
    expect(text).toMatch(/pm/i);
  });

  it('is nothing once that time has passed', () => {
    expect(latestEndLabel(at('15:30'), MONDAY_3PM)).toBeNull();
    expect(latestEndLabel(at('14:00'), MONDAY_3PM)).toBeNull();
  });

  it('is nothing for a station open all day', () => {
    expect(latestEndLabel(at('23:59'), MONDAY_3PM)).toBeNull();
  });

  it('is nothing when there are no readable hours for today, or closing is within the buffer of midnight', () => {
    expect(latestEndLabel({}, MONDAY_3PM)).toBeNull();
    expect(latestEndLabel(at('soon'), MONDAY_3PM)).toBeNull();
    expect(latestEndLabel(at('00:20'), MONDAY_3PM)).toBeNull();
  });
});
