import { describe, expect, it } from 'vitest';
import i18n from 'i18next';
import '@/lib/i18n';
import hi from '@/lib/i18n/locales/hi.json';
import { lockerSummary as lockerSummaryWith, readSelection, selectionParams } from '@/lib/booking-flow/selection';
import type { Translate } from '@/lib/stations/locker-layout';
import type { LockerSelection } from '@/lib/booking-flow/selection';

const t: Translate = (key, params) => String(i18n.t(key, params ?? {}));
const lockerSummary = (value: Parameters<typeof lockerSummaryWith>[0]) => lockerSummaryWith(value, t);

const selection: LockerSelection = {
  stationId: 's-1',
  lockerId: 'l-1',
  lockerNumber: 'A1',
  lockerSize: 'small',
  lockerName: 'Small',
};

function reader(values: Record<string, string>): (key: string) => string | null {
  const map = new Map(Object.entries(values));
  return (key) => map.get(key) ?? null;
}

describe('selectionParams', () => {
  it('writes the five fields in a fixed order', () => {
    expect([...selectionParams(selection).keys()]).toEqual(['stationId', 'lockerId', 'lockerNumber', 'lockerSize', 'lockerName']);
  });
  it('keeps awkward values inside their own field', () => {
    const awkward = { ...selection, stationId: 's&x=1', lockerName: 'A&B=C #1 ü' };
    const params = selectionParams(awkward);
    expect([...params.keys()]).toHaveLength(5);
    expect(readSelection((key) => new URLSearchParams(params.toString()).get(key))).toEqual(awkward);
  });
});

describe('readSelection', () => {
  it('reads a complete choice', () => {
    expect(readSelection(reader({ ...selection }))).toEqual(selection);
  });
  it.each([['stationId'], ['lockerId'], ['lockerSize']])('refuses a choice with no %s', (field) => {
    const values: Record<string, string> = { ...selection };
    delete values[field];
    expect(readSelection(reader(values))).toBeNull();
  });
  it.each([['stationId'], ['lockerId'], ['lockerSize']])('refuses an empty or blank %s', (field) => {
    expect(readSelection(reader({ ...selection, [field]: '' }))).toBeNull();
    expect(readSelection(reader({ ...selection, [field]: '   ' }))).toBeNull();
  });
  it('only needs the number and name for display, so they may be missing', () => {
    const result = readSelection(reader({ stationId: 's-1', lockerId: 'l-1', lockerSize: 'small' }));
    expect(result).toEqual({ stationId: 's-1', lockerId: 'l-1', lockerNumber: '', lockerSize: 'small', lockerName: '' });
  });
  it('refuses an address with nothing in it', () => {
    expect(readSelection(() => null)).toBeNull();
  });
  it('ignores other fields in the address', () => {
    expect(readSelection(reader({ ...selection, utm_source: 'x' }))).toEqual(selection);
  });
});

describe('lockerSummary', () => {
  it('shows the name and the number', () => {
    expect(lockerSummary(selection)).toBe('Small · A1');
  });
  it('falls back to the size name when the server gave no name', () => {
    expect(lockerSummary({ ...selection, lockerName: '', lockerSize: 'phone' })).toBe('Phone Locker · A1');
  });
  it('leaves out a missing number', () => {
    expect(lockerSummary({ ...selection, lockerNumber: '' })).toBe('Small');
  });
});

describe('lockerSummary in Hindi', () => {
  it('writes the size name in Hindi when the server gave no name', async () => {
    await i18n.changeLanguage('hi');
    try {
      expect(lockerSummary({ ...selection, lockerName: '', lockerSize: 'phone' })).toBe(`${hi.lockerSize.phone} · A1`);
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});
