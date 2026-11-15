import { describe, expect, it } from 'vitest';
import { formatDateTime, formatTime } from '@/lib/dates/format-date-time';

const iso = new Date(2026, 10, 2, 19, 41).toISOString();

describe('formatDateTime', () => {
  it('shows the day, the month, the year and the time', () => {
    const text = formatDateTime(iso);
    expect(text).toMatch(/02/);
    expect(text).toMatch(/Nov/);
    expect(text).toMatch(/2026/);
    expect(text).toMatch(/07:41/);
    expect(text).toMatch(/pm/i);
  });

  it('shows a dash for a time it cannot read', () => {
    expect(formatDateTime('nope')).toBe('—');
  });
});

describe('formatTime', () => {
  it('shows only the time', () => {
    const text = formatTime(iso);
    expect(text).toMatch(/07:41/);
    expect(text).toMatch(/pm/i);
    expect(text).not.toMatch(/2026/);
  });

  it('shows a dash for a time it cannot read', () => {
    expect(formatTime('nope')).toBe('—');
  });
});
