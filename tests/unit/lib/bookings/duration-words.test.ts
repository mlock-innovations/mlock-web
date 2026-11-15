import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { durationWords } from '@/lib/bookings/duration-words';

function lookup(tree: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), tree);
}

describe('durationWords', () => {
  it.each([
    [0, 'bookings.durationMinutes', { minutes: 0 }],
    [45, 'bookings.durationMinutes', { minutes: 45 }],
    [60, 'bookings.detail.durationHour', { hours: 1 }],
    [120, 'bookings.detail.durationHours', { hours: 2 }],
    [135, 'bookings.detail.durationHoursMinutes', { hours: 2, minutes: 15 }],
    [75, 'bookings.detail.durationHoursMinutes', { hours: 1, minutes: 15 }],
  ])('writes %i minutes the way the phone does', (total, key, params) => {
    expect(durationWords(total)).toEqual({ key, params });
  });

  it('only uses words that exist in English and Hindi, with the numbers they need', () => {
    for (const total of [0, 45, 60, 120, 135]) {
      const { key, params } = durationWords(total);
      for (const tree of [en, hi]) {
        const text = lookup(tree, key);
        expect(typeof text).toBe('string');
        for (const name of Object.keys(params)) expect(text).toContain(`{{${name}}}`);
      }
    }
  });
});
