import { describe, expect, it } from 'vitest';
import en from '@/lib/i18n/locales/en.json';
import { bookButtonKey } from '@/lib/stations/book-button';
import type { StationStatus } from '@/lib/stations/types';

describe('bookButtonKey', () => {
  it('says Maintenance for a station under maintenance, open or not', () => {
    expect(bookButtonKey('maintenance', true)).toBe('station.maintenance');
    expect(bookButtonKey('maintenance', false)).toBe('station.maintenance');
  });
  it('says Unavailable for an inactive station, open or not', () => {
    expect(bookButtonKey('inactive', true)).toBe('station.unavailable');
    expect(bookButtonKey('inactive', false)).toBe('station.unavailable');
  });
  it('says Book Now for an active station that is open', () => {
    expect(bookButtonKey('active', true)).toBe('station.bookNow');
  });
  it('says Closed for an active station outside its hours', () => {
    expect(bookButtonKey('active', false)).toBe('station.closed');
  });
  it('only ever returns words that exist in the English text file', () => {
    const statuses: StationStatus[] = ['active', 'maintenance', 'inactive'];
    for (const status of statuses) {
      for (const isOpen of [true, false]) {
        const [section, name] = bookButtonKey(status, isOpen).split('.');
        const texts = en as unknown as Record<string, Record<string, string>>;
        expect(texts[section ?? '']?.[name ?? '']).toBeTypeOf('string');
      }
    }
  });
});
