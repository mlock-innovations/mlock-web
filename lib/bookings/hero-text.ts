import type { Hero } from '@/lib/money-flow/overtime/booking-clock';

/** The small button under the countdown after checkout: which words, and the time to put in them (if any). */
export interface HeroCompact {
  readonly key: 'bookings.hero.closeDoorTimer' | 'bookings.hero.closeDoor' | 'bookings.hero.closeDoorNow';
  readonly time: string | null;
}

export interface HeroTextKeys {
  readonly labelKey: string;
  readonly noteKey: string | null;
  readonly compact: HeroCompact | null;
}

/** "02:30" becomes "2:30": the small button shows minutes without a leading zero, as the phone app does. */
function compactTime(value: string): string | null {
  const match = /^(\d+):(\d{2})$/.exec(value);
  return match === null ? null : `${Number(match[1])}:${match[2]}`;
}

/**
 * The words around the big countdown, as text keys so they can be shown in the person's language. The numbers
 * stay in `bookingHero`; this only says which words go with them. `doorOpen` decides what to tell the person to
 * do with the door while the free time runs.
 */
export function heroText(hero: Hero, doorOpen: boolean): HeroTextKeys {
  if (hero.kind === 'countdown') {
    return { labelKey: hero.tone === 'overtime' ? 'bookings.overtime' : 'bookings.timeRemaining', noteKey: null, compact: null };
  }
  if (hero.kind === 'extra-time') {
    return {
      labelKey: 'bookings.hero.extraTime',
      noteKey: 'bookings.hero.extraNote',
      compact: { key: 'bookings.hero.closeDoorNow', time: null },
    };
  }
  const time = compactTime(hero.value);
  return {
    labelKey: 'bookings.hero.freeTime',
    noteKey: doorOpen ? 'bookings.hero.noteDoorOpen' : 'bookings.hero.noteDoorClosed',
    compact: time === null ? { key: 'bookings.hero.closeDoor', time: null } : { key: 'bookings.hero.closeDoorTimer', time },
  };
}
