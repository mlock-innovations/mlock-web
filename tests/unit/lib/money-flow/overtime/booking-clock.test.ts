import { describe, expect, it } from 'vitest';
import {
  bookingEndMs,
  bookingHero,
  formatCountdown,
  formatMinSec,
  serverOffsetMs,
} from '@/lib/money-flow/overtime/booking-clock';

const T0 = Date.parse('2026-11-02T10:00:00Z');
const hero = (overrides: Partial<Parameters<typeof bookingHero>[0]> = {}) =>
  bookingHero({ timeLeftMs: 60_000, checkoutRequestedAt: null, freeMinutes: 5, serverOffset: 0, nowMs: T0, doorOpen: false, ...overrides });

describe('bookingEndMs', () => {
  it('is the real start plus the length once started', () => {
    expect(bookingEndMs({ actualStart: '2026-11-02T10:00:00Z', scheduledEnd: '2026-11-02T12:00:00Z', durationMinutes: 60 })).toBe(T0 + 3_600_000);
  });
  it('is the scheduled end before it started', () => {
    expect(bookingEndMs({ actualStart: null, scheduledEnd: '2026-11-02T12:00:00Z', durationMinutes: 60 })).toBe(Date.parse('2026-11-02T12:00:00Z'));
  });
  it('is nothing when the dates cannot be read', () => {
    expect(bookingEndMs({ actualStart: 'soon', scheduledEnd: 'x', durationMinutes: 60 })).toBeNull();
    expect(bookingEndMs({ actualStart: null, scheduledEnd: 'x', durationMinutes: 60 })).toBeNull();
  });
});

describe('serverOffsetMs', () => {
  it('is how far the server clock is ahead', () => {
    expect(serverOffsetMs('2026-11-02T10:00:05Z', T0)).toBe(5000);
    expect(serverOffsetMs('2026-11-02T09:59:55Z', T0)).toBe(-5000);
  });
  it.each([[undefined], [null], ['soon']])('is 0 for %j', (value) => {
    expect(serverOffsetMs(value, T0)).toBe(0);
  });
});

describe('formatCountdown', () => {
  it('shows hours, minutes and seconds', () => {
    expect(formatCountdown(3_723_000)).toEqual({ text: '01:02:03', isOvertime: false });
  });
  it('shows overtime as a positive time with the flag set', () => {
    expect(formatCountdown(-61_000)).toEqual({ text: '00:01:01', isOvertime: true });
  });
  it('is zero, not overtime, at exactly zero', () => {
    expect(formatCountdown(0)).toEqual({ text: '00:00:00', isOvertime: false });
  });
});

describe('formatMinSec', () => {
  it.each([[0, '00:00'], [65, '01:05'], [4510, '75:10'], [-5, '00:00'], [9.9, '00:09']])('%j seconds reads %j', (seconds, text) => {
    expect(formatMinSec(seconds)).toBe(text);
  });
});

describe('bookingHero before checkout', () => {
  it('shows the countdown', () => {
    expect(hero({ timeLeftMs: 3_723_000 })).toMatchObject({ kind: 'countdown', tone: 'normal', value: '01:02:03' });
  });
  it('shows overtime with a plus sign', () => {
    expect(hero({ timeLeftMs: -61_000 })).toMatchObject({ kind: 'countdown', tone: 'overtime', value: '+00:01:01' });
  });
  it('shows zero when the end could not be read', () => {
    expect(hero({ timeLeftMs: null })).toMatchObject({ kind: 'countdown', value: '00:00:00' });
  });
  it('treats an empty checkout time as no checkout', () => {
    expect(hero({ checkoutRequestedAt: '' }).kind).toBe('countdown');
  });
});

describe('bookingHero after checkout', () => {
  const asked = '2026-11-02T10:00:00Z';

  it('counts down the free time to close the door', () => {
    const result = hero({ checkoutRequestedAt: asked, nowMs: T0 + 90_000 });
    expect(result).toMatchObject({ kind: 'free-time', tone: 'warning', value: '03:30', label: 'Free time to close the door', compactLabel: 'Close door · 3:30' });
  });

  it('rounds a part second up so the clock never shows 00:00 while time is left', () => {
    expect(hero({ checkoutRequestedAt: asked, nowMs: T0 + 299_500 }).value).toBe('00:01');
  });

  it('changes the note when the door is open', () => {
    expect(hero({ checkoutRequestedAt: asked, doorOpen: true }).note).toBe('Take your belongings, then close the door.');
    expect(hero({ checkoutRequestedAt: asked, doorOpen: false }).note).toBe('Open the door, take your belongings, then close it.');
  });

  it('switches to extra time the moment the free time runs out', () => {
    expect(hero({ checkoutRequestedAt: asked, nowMs: T0 + 300_000 })).toMatchObject({ kind: 'extra-time', tone: 'overtime', value: '+00:00', compactLabel: 'Close door now' });
    expect(hero({ checkoutRequestedAt: asked, nowMs: T0 + 300_000 + 125_000 }).value).toBe('+02:05');
  });

  it('uses the free minutes the server sent, and 5 when it sent none or nonsense', () => {
    expect(hero({ checkoutRequestedAt: asked, freeMinutes: 10, nowMs: T0 + 300_000 }).kind).toBe('free-time');
    expect(hero({ checkoutRequestedAt: asked, freeMinutes: 0, nowMs: T0 + 1000 }).kind).toBe('extra-time');
    for (const freeMinutes of [null, undefined, -3, Number.NaN]) {
      expect(hero({ checkoutRequestedAt: asked, freeMinutes, nowMs: T0 + 299_000 }).kind).toBe('free-time');
      expect(hero({ checkoutRequestedAt: asked, freeMinutes, nowMs: T0 + 300_000 }).kind).toBe('extra-time');
    }
  });

  it('uses the server clock, not the phone clock', () => {
    const phoneBehind = hero({ checkoutRequestedAt: asked, nowMs: T0 + 30_000, serverOffset: 60_000 });
    expect(phoneBehind.value).toBe('03:30');
  });

  it('never makes up a number from a checkout time it cannot read', () => {
    expect(hero({ checkoutRequestedAt: 'soon' })).toMatchObject({ kind: 'free-time', value: '--:--', compactLabel: 'Close the door' });
  });
});
