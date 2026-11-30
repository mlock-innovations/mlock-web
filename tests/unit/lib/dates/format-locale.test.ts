import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDateTime, formatTime } from '@/lib/dates/format-date-time';

const ISO = '2026-11-02T14:11:00.000Z';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('formatDateTime and formatTime: the language of the date', () => {
  it('writes the date and time in the language it is given', () => {
    const spy = vi.spyOn(Date.prototype, 'toLocaleString');
    formatDateTime(ISO, 'hi-IN');
    expect(spy).toHaveBeenCalledWith('hi-IN', expect.any(Object));
  });

  it('writes the time in the language it is given', () => {
    const spy = vi.spyOn(Date.prototype, 'toLocaleTimeString');
    formatTime(ISO, 'hi-IN');
    expect(spy).toHaveBeenCalledWith('hi-IN', expect.any(Object));
  });

  it('keeps writing Indian English when no language is given', () => {
    const dateSpy = vi.spyOn(Date.prototype, 'toLocaleString');
    const timeSpy = vi.spyOn(Date.prototype, 'toLocaleTimeString');
    formatDateTime(ISO);
    formatTime(ISO);
    expect(dateSpy).toHaveBeenCalledWith('en-IN', expect.any(Object));
    expect(timeSpy).toHaveBeenCalledWith('en-IN', expect.any(Object));
  });

  it('still shows a dash for a time it cannot read, in any language', () => {
    expect(formatDateTime('nope', 'hi-IN')).toBe('—');
    expect(formatTime('nope', 'hi-IN')).toBe('—');
  });
});
