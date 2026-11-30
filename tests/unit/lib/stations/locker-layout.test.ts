import i18n from 'i18next';
import { describe, expect, it } from 'vitest';
import '@/lib/i18n';
import hi from '@/lib/i18n/locales/hi.json';
import {
  availableLockerCount,
  buildCabinet as buildCabinetWith,
  lockerCellView as lockerCellViewWith,
  reconcileSelection,
  sizeDetails as sizeDetailsWith,
  sizeLabel as sizeLabelWith,
  toggleLockerSelection,
} from '@/lib/stations/locker-layout';
import type { Translate } from '@/lib/stations/locker-layout';
import type { Locker } from '@/lib/stations/types';

const t: Translate = (key, params) => String(i18n.t(key, params ?? {}));
const buildCabinet = (lockers: readonly Locker[]) => buildCabinetWith(lockers, t);
const lockerCellView = (locker: Locker) => lockerCellViewWith(locker, t);
const sizeDetails = (lockers: readonly Locker[]) => sizeDetailsWith(lockers, t);
const sizeLabel = (size: string) => sizeLabelWith(size, t);

function locker(over: Partial<Locker> = {}): Locker {
  return {
    id: 'l-1',
    lockerNumber: 'A1',
    rowPosition: 1,
    columnPosition: 1,
    status: 'available',
    size: 'small',
    displayName: 'Small',
    heightCm: 30,
    widthCm: 40,
    depthCm: 50,
    maxWeightKg: 10,
    ...over,
  };
}

describe('sizeLabel', () => {
  it.each([
    ['phone', 'Phone Locker'],
    ['small', 'Small'],
    ['medium', 'Medium'],
    ['large', 'Large'],
    ['xl', 'Xl'],
    ['', 'Locker'],
  ])('names %s as %s', (size, label) => {
    expect(sizeLabel(size)).toBe(label);
  });
});

describe('buildCabinet', () => {
  it('is empty when there are no lockers', () => {
    expect(buildCabinet([])).toEqual([]);
  });

  it('puts the rows in the order phone, small, medium, large whatever order they arrive in', () => {
    const rows = buildCabinet([
      locker({ id: '1', size: 'large' }),
      locker({ id: '2', size: 'phone' }),
      locker({ id: '3', size: 'medium' }),
      locker({ id: '4', size: 'small' }),
    ]);
    expect(rows.map((r) => r.size)).toEqual(['phone', 'small', 'medium', 'large']);
    expect(rows.map((r) => r.label)).toEqual(['Phone Locker', 'Small', 'Medium', 'Large']);
  });

  it('puts a size it does not know last', () => {
    const rows = buildCabinet([locker({ id: '1', size: 'xl' }), locker({ id: '2', size: 'large' }), locker({ id: '3', size: '' })]);
    expect(rows.map((r) => r.size)).toEqual(['large', 'xl', '']);
  });

  it('sorts a row by column, then row, then locker number', () => {
    const rows = buildCabinet([
      locker({ id: 'd', columnPosition: 2, rowPosition: 1, lockerNumber: 'B1' }),
      locker({ id: 'c', columnPosition: 1, rowPosition: 2, lockerNumber: 'A2' }),
      locker({ id: 'b', columnPosition: 1, rowPosition: 1, lockerNumber: 'A10' }),
      locker({ id: 'a', columnPosition: 1, rowPosition: 1, lockerNumber: 'A1' }),
    ]);
    expect(rows[0]?.lockers.map((l) => l.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('does not change the list it was given', () => {
    const input = [locker({ id: 'b', columnPosition: 2 }), locker({ id: 'a', columnPosition: 1 })];
    const copy = [...input];
    buildCabinet(input);
    expect(input).toEqual(copy);
  });

  it('keeps every locker exactly once', () => {
    const input = [locker({ id: '1' }), locker({ id: '2', size: 'large' }), locker({ id: '3', size: 'phone' })];
    expect(buildCabinet(input).flatMap((r) => r.lockers)).toHaveLength(3);
  });
});

describe('availableLockerCount', () => {
  it('counts only free lockers', () => {
    expect(
      availableLockerCount([
        locker({ id: '1' }),
        locker({ id: '2', status: 'maintenance' }),
        locker({ id: '3', status: 'unavailable' }),
        locker({ id: '4' }),
      ]),
    ).toBe(2);
  });
  it('is zero for none', () => {
    expect(availableLockerCount([])).toBe(0);
  });
});

describe('lockerCellView', () => {
  it('shows a free locker as selectable', () => {
    expect(lockerCellView(locker())).toEqual({ label: 'Free', tone: 'free', selectable: true, showCross: false });
  });
  it('shows a locker under maintenance as not selectable, without a cross', () => {
    expect(lockerCellView(locker({ status: 'maintenance' }))).toEqual({
      label: 'Maintenance',
      tone: 'maintenance',
      selectable: false,
      showCross: false,
    });
  });
  it('shows an unavailable locker as not selectable, with a cross', () => {
    expect(lockerCellView(locker({ status: 'unavailable' }))).toEqual({
      label: 'Not available',
      tone: 'unavailable',
      selectable: false,
      showCross: true,
    });
  });
  it('never says who is using a locker or that anyone is', () => {
    const words = (['available', 'maintenance', 'unavailable'] as const).map((status) => lockerCellView(locker({ status })).label.toLowerCase());
    for (const word of words) {
      expect(word).not.toMatch(/held|use|occupied|booked|offline/);
    }
  });
});

describe('toggleLockerSelection', () => {
  it('selects a free locker', () => {
    expect(toggleLockerSelection(null, locker({ id: 'a' }))).toBe('a');
  });
  it('switches to another free locker', () => {
    expect(toggleLockerSelection('a', locker({ id: 'b' }))).toBe('b');
  });
  it('clears the choice when the same locker is tapped again', () => {
    expect(toggleLockerSelection('a', locker({ id: 'a' }))).toBeNull();
  });
  it.each([['maintenance'], ['unavailable']] as const)('ignores a %s locker and keeps the current choice', (status) => {
    expect(toggleLockerSelection('a', locker({ id: 'b', status }))).toBe('a');
    expect(toggleLockerSelection(null, locker({ id: 'b', status }))).toBeNull();
  });
});

describe('reconcileSelection', () => {
  it('has nothing to reconcile without a choice', () => {
    expect(reconcileSelection(null, [locker()])).toBeNull();
  });
  it('keeps a choice that is still free', () => {
    expect(reconcileSelection('l-1', [locker()])).toBe('l-1');
  });
  it.each([['maintenance'], ['unavailable']] as const)('clears a choice that is now %s', (status) => {
    expect(reconcileSelection('l-1', [locker({ status })])).toBeNull();
  });
  it('clears a choice that is no longer in the list', () => {
    expect(reconcileSelection('l-1', [locker({ id: 'other' })])).toBeNull();
    expect(reconcileSelection('l-1', [])).toBeNull();
  });
});

describe('sizeDetails', () => {
  it('is empty when there are no lockers', () => {
    expect(sizeDetails([])).toEqual([]);
  });

  it('lists each size that exists, in the fixed order, once', () => {
    const details = sizeDetails([
      locker({ id: '1', size: 'large', heightCm: 60, widthCm: 50, depthCm: 70, maxWeightKg: 25 }),
      locker({ id: '2', size: 'small' }),
      locker({ id: '3', size: 'small' }),
    ]);
    expect(details).toEqual([
      { size: 'small', label: 'Small', dimensions: '30 × 40 × 50 cm · Max 10 kg' },
      { size: 'large', label: 'Large', dimensions: '60 × 50 × 70 cm · Max 25 kg' },
    ]);
  });

  it('has no dimensions when any one of them is missing', () => {
    expect(sizeDetails([locker({ depthCm: null })])[0]?.dimensions).toBeNull();
    expect(sizeDetails([locker({ maxWeightKg: null })])[0]?.dimensions).toBeNull();
  });

  it('leaves out a size it does not know', () => {
    expect(sizeDetails([locker({ size: 'xl' })])).toEqual([]);
  });

  it('shows a size even when every locker of it is taken', () => {
    expect(sizeDetails([locker({ status: 'unavailable', size: 'medium' })])).toHaveLength(1);
  });
});

describe('sizes named like built-in JavaScript words', () => {
  it.each([['constructor'], ['toString'], ['__proto__'], ['hasOwnProperty']])('treats %s as an unknown size', (size) => {
    expect(buildCabinet([locker({ id: '1', size }), locker({ id: '2', size: 'large' })]).map((r) => r.size)).toEqual(['large', size]);
    expect(typeof sizeLabel(size)).toBe('string');
  });
});

async function inHindi(run: () => void): Promise<void> {
  await i18n.changeLanguage('hi');
  try {
    run();
  } finally {
    await i18n.changeLanguage('en');
  }
}

describe('in Hindi', () => {
  it('names the known sizes in Hindi and leaves a size it does not know as the server sent it', async () => {
    await inHindi(() => {
      expect(sizeLabel('phone')).toBe(hi.lockerSize.phone);
      expect(sizeLabel('small')).toBe(hi.lockerSize.small);
      expect(sizeLabel('medium')).toBe(hi.lockerSize.medium);
      expect(sizeLabel('large')).toBe(hi.lockerSize.large);
      expect(sizeLabel('')).toBe(hi.lockerSize.fallback);
      expect(sizeLabel('xl')).toBe('Xl');
    });
  });

  it('writes the row labels of the locker wall in Hindi', async () => {
    await inHindi(() => {
      expect(buildCabinet([locker({ size: 'phone' })])[0]?.label).toBe(hi.lockerSize.phone);
    });
  });

  it('writes what each locker shows in Hindi, with the same words as the legend', async () => {
    await inHindi(() => {
      expect(lockerCellView(locker()).label).toBe(hi.lockerPicker.legendFree);
      expect(lockerCellView(locker({ status: 'maintenance' })).label).toBe(hi.lockerPicker.legendMaintenance);
      expect(lockerCellView(locker({ status: 'unavailable' })).label).toBe(hi.lockerPicker.legendNotAvailable);
    });
  });

  it('writes the size and weight line in Hindi', async () => {
    await inHindi(() => {
      expect(sizeDetails([locker()])[0]?.dimensions).toBe('30 × 40 × 50 सेमी · अधिकतम 10 किलो');
    });
  });
});
