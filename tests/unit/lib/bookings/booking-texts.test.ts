import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { heroText } from '@/lib/bookings/hero-text';
import { historyRowFacts } from '@/lib/bookings/history-rows';
import { eventPresentation } from '@/lib/bookings/timeline-events';
import { bookingHero } from '@/lib/money-flow/overtime/booking-clock';
import type { HeroInput } from '@/lib/money-flow/overtime/booking-clock';

function lookup(tree: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), tree);
}

function leaves(node: unknown, prefix: string): string[] {
  if (typeof node === 'string') return [prefix];
  if (node === null || typeof node !== 'object') return [];
  return Object.entries(node as Record<string, unknown>).flatMap(([name, child]) => leaves(child, prefix === '' ? name : `${prefix}.${name}`));
}

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g)].map((m) => m[1] ?? '').sort();
}

const EVENT_TYPES = [
  'booking_confirmed',
  'booking_checked_in',
  'booking_checked_out',
  'booking_cancelled',
  'booking_expired',
  'payment_succeeded',
  'payment_failed',
  'overtime_payment_succeeded',
  'door_opened',
  'door_closed',
];

const input = (changes: Partial<HeroInput> = {}): HeroInput => ({
  timeLeftMs: 600_000,
  checkoutRequestedAt: null,
  freeMinutes: 5,
  serverOffset: 0,
  nowMs: Date.parse('2026-11-03T10:02:30.000Z'),
  doorOpen: false,
  ...changes,
});
const CHECKOUT = '2026-11-03T10:00:00.000Z';

/** Every text key the booking screen is built on. The screen may only use keys from this list or from the existing ones. */
const SCREEN_KEYS = [
  'bookings.activeBooking', 'bookings.phoneInside', 'bookings.openDoor', 'bookings.doorIsOpen', 'bookings.closeDoorToContinue',
  'bookings.closeDoorButton', 'bookings.doorOpenChip', 'bookings.doorClosedChip', 'bookings.doorOpenShort', 'bookings.doorClosedShort',
  'bookings.paidViaWallet', 'bookings.paidViaRazorpay', 'bookings.stationAndLocker', 'bookings.size', 'bookings.receipt', 'bookings.paid',
  'bookings.lockerCharge', 'bookings.overtimeCharge', 'bookings.totalPaid', 'bookings.overtimeNote', 'bookings.overtimeGrowsNote', 'bookings.completingTitle',
  'bookings.completingSub', 'bookings.noPast', 'bookings.phoneStored', 'bookings.durationMinutes', 'bookings.methodWallet', 'bookings.methodRazorpay',
  'bookings.timeline.title', 'bookings.timeline.empty', 'bookings.timeline.amount', 'bookings.timeline.paidOf', 'bookings.timeline.via',
  'bookings.timeline.methodWallet', 'bookings.timeline.methodRazorpay', 'bookings.timeline.reference', 'bookings.timeline.invoice', 'bookings.timeline.reason',
  'bookings.dialogs.checkedOutTitle', 'bookings.dialogs.checkedOutMsg', 'bookings.dialogs.doorOpenFailedTitle', 'bookings.dialogs.doorOpenFailedMsg',
  'bookings.dialogs.doorOpenFailedDefault', 'bookings.dialogs.checkoutFailedTitle', 'bookings.dialogs.checkoutFailedDefault',
  'bookings.dialogs.checkoutDelayedTitle', 'bookings.dialogs.checkoutDelayedMsg', 'bookings.dialogs.insufficientTitle', 'bookings.dialogs.insufficientMsg',
  'bookings.dialogs.paymentFailedTitle', 'bookings.dialogs.paymentFailedDefault', 'bookings.dialogs.notConfirmedTitle', 'bookings.dialogs.notConfirmedMsg',
  'bookings.dialogs.amountChangedTitle', 'bookings.dialogs.amountChangedMsg',
];

describe('booking texts', () => {
  const heroes = [
    bookingHero(input()),
    bookingHero(input({ timeLeftMs: -1000 })),
    bookingHero(input({ checkoutRequestedAt: CHECKOUT })),
    bookingHero(input({ checkoutRequestedAt: CHECKOUT, nowMs: Date.parse('2026-11-03T10:07:00.000Z') })),
    bookingHero(input({ checkoutRequestedAt: 'unreadable' })),
  ];
  const keysFromCode = [
    ...heroes.flatMap((hero) => [true, false].flatMap((open) => {
      const text = heroText(hero, open);
      return [text.labelKey, text.noteKey, text.compact?.key].filter((key): key is string => typeof key === 'string');
    })),
    ...EVENT_TYPES.flatMap((type) => {
      const shown = eventPresentation(type);
      return shown.known ? [shown.labelKey, shown.descriptionKey] : [];
    }),
    ...['completed', 'cancelled', 'confirmed', 'active', 'expired', 'pending'].map((status) => {
      const key = historyRowFacts({ id: 'x', invoiceNumber: '', status, scheduledStart: '', durationMinutes: null, amountPaise: null, paymentGateway: '', phoneStored: false }).statusLabelKey;
      return key ?? '';
    }),
  ];

  it.each([['English', en], ['Hindi', hi]])('%s has every key the booking logic can produce', (_name, tree) => {
    const missing = [...new Set([...keysFromCode, ...SCREEN_KEYS])].filter((key) => typeof lookup(tree, key) !== 'string' || lookup(tree, key) === '');
    expect(missing).toEqual([]);
  });

  it('Hindi has every booking text English has, with the same {{placeholders}}', () => {
    const problems: string[] = [];
    for (const key of leaves(lookup(en, 'bookings'), 'bookings')) {
      const hindi = lookup(hi, key);
      const english = lookup(en, key);
      if (typeof hindi !== 'string' || hindi === '') problems.push(`${key}: missing in Hindi`);
      else if (typeof english === 'string' && placeholders(hindi).join() !== placeholders(english).join()) problems.push(`${key}: placeholders differ`);
    }
    expect(problems).toEqual([]);
  });

  it('English words around the countdown are exactly what the hero code produced before', () => {
    const [, , free, extra] = heroes;
    if (free === undefined || extra === undefined || free.kind !== 'free-time' || extra.kind !== 'extra-time') throw new Error('unexpected hero');
    expect(lookup(en, 'bookings.hero.freeTime')).toBe(free.label);
    expect(lookup(en, 'bookings.hero.noteDoorClosed')).toBe(free.note);
    expect(lookup(en, 'bookings.hero.extraTime')).toBe(extra.label);
    expect(lookup(en, 'bookings.hero.extraNote')).toBe(extra.note);
    expect(lookup(en, 'bookings.hero.closeDoorNow')).toBe(extra.compactLabel);
    expect(String(lookup(en, 'bookings.hero.closeDoorTimer')).replace('{{time}}', '2:30')).toBe(free.compactLabel);
    const open = bookingHero(input({ checkoutRequestedAt: CHECKOUT, doorOpen: true }));
    if (open.kind !== 'free-time') throw new Error('unexpected hero');
    expect(lookup(en, 'bookings.hero.noteDoorOpen')).toBe(open.note);
    const unreadable = heroes[4];
    if (unreadable === undefined || unreadable.kind !== 'free-time') throw new Error('unexpected hero');
    expect(lookup(en, 'bookings.hero.closeDoor')).toBe(unreadable.compactLabel);
  });
});
