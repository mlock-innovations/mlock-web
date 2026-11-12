import { describe, expect, it } from 'vitest';
import { heroText } from '@/lib/bookings/hero-text';
import { bookingHero } from '@/lib/money-flow/overtime/booking-clock';
import type { HeroInput } from '@/lib/money-flow/overtime/booking-clock';

const CHECKOUT = '2026-11-03T10:00:00.000Z';
const at = (iso: string): number => Date.parse(iso);

const input = (changes: Partial<HeroInput> = {}): HeroInput => ({
  timeLeftMs: 600_000,
  checkoutRequestedAt: null,
  freeMinutes: 5,
  serverOffset: 0,
  nowMs: at('2026-11-03T10:00:00.000Z'),
  doorOpen: false,
  ...changes,
});

describe('heroText', () => {
  it('before checkout names the time left', () => {
    expect(heroText(bookingHero(input()), false)).toEqual({ labelKey: 'bookings.timeRemaining', noteKey: null, compact: null });
  });

  it('before checkout names overtime once the booking is over', () => {
    expect(heroText(bookingHero(input({ timeLeftMs: -5_000 })), false)).toEqual({ labelKey: 'bookings.overtime', noteKey: null, compact: null });
  });

  it('after checkout, in the free time, tells what to do with the door that is closed', () => {
    const hero = bookingHero(input({ checkoutRequestedAt: CHECKOUT, nowMs: at('2026-11-03T10:02:30.000Z') }));
    expect(hero.value).toBe('02:30');
    expect(heroText(hero, false)).toEqual({
      labelKey: 'bookings.hero.freeTime',
      noteKey: 'bookings.hero.noteDoorClosed',
      compact: { key: 'bookings.hero.closeDoorTimer', time: '2:30' },
    });
  });

  it('after checkout, in the free time, tells what to do with the door that is open', () => {
    const hero = bookingHero(input({ checkoutRequestedAt: CHECKOUT, nowMs: at('2026-11-03T10:04:59.000Z'), doorOpen: true }));
    expect(heroText(hero, true)).toEqual({
      labelKey: 'bookings.hero.freeTime',
      noteKey: 'bookings.hero.noteDoorOpen',
      compact: { key: 'bookings.hero.closeDoorTimer', time: '0:01' },
    });
  });

  it('shows the minutes without a leading zero on the small button, as the phone app does', () => {
    const hero = bookingHero(input({ checkoutRequestedAt: CHECKOUT, nowMs: at('2026-11-03T10:00:00.000Z') }));
    expect(hero.value).toBe('05:00');
    expect(heroText(hero, false).compact).toEqual({ key: 'bookings.hero.closeDoorTimer', time: '5:00' });
  });

  it('after the free time, counts extra time and says it is charged', () => {
    const hero = bookingHero(input({ checkoutRequestedAt: CHECKOUT, nowMs: at('2026-11-03T10:06:10.000Z') }));
    expect(hero.value).toBe('+01:10');
    expect(heroText(hero, false)).toEqual({
      labelKey: 'bookings.hero.extraTime',
      noteKey: 'bookings.hero.extraNote',
      compact: { key: 'bookings.hero.closeDoorNow', time: null },
    });
  });

  it('shows no number on the small button when the checkout time cannot be read', () => {
    const hero = bookingHero(input({ checkoutRequestedAt: 'not a time' }));
    expect(hero.value).toBe('--:--');
    expect(heroText(hero, true)).toEqual({
      labelKey: 'bookings.hero.freeTime',
      noteKey: 'bookings.hero.noteDoorOpen',
      compact: { key: 'bookings.hero.closeDoor', time: null },
    });
  });
});
