import { describe, expect, it } from 'vitest';
import i18n from 'i18next';
import '@/lib/i18n';
import hi from '@/lib/i18n/locales/hi.json';
import { lockerLabel as lockerLabelWith } from '@/lib/booking-flow/duration/locker-label';
import type { Translate } from '@/lib/stations/locker-layout';

const t: Translate = (key, params) => String(i18n.t(key, params ?? {}));
const lockerLabel = (value: Parameters<typeof lockerLabelWith>[0]) => lockerLabelWith(value, t);

describe('lockerLabel', () => {
  it('uses the name the server gave the locker', () => {
    expect(lockerLabel({ lockerName: 'Phone Locker', lockerSize: 'phone' })).toBe('Phone Locker');
  });
  it('falls back to the size label when there is no name', () => {
    expect(lockerLabel({ lockerName: '', lockerSize: 'small' })).toBe('Small');
  });
});

describe('lockerLabel in Hindi', () => {
  it('writes the size name in Hindi when the server gave no name', async () => {
    await i18n.changeLanguage('hi');
    try {
      expect(lockerLabel({ lockerName: '', lockerSize: 'small' })).toBe(hi.lockerSize.small);
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});
