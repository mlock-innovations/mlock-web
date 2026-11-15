import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseLockerSpecs } from '@/lib/bookings/parse-locker-specs';

const locker = (changes: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'l-1',
  lockerNumber: 'M01',
  displayName: 'Medium',
  size: 'medium',
  heightCm: 30,
  widthCm: 40,
  depthCm: 50,
  maxWeightKg: 15,
  rowPosition: 2,
  columnPosition: 3,
  status: 'available',
  ...changes,
});

function refusal(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('parseLockerSpecs', () => {
  it('reads the locker out of the answer', () => {
    expect(parseLockerSpecs({ locker: locker() })).toEqual({
      lockerNumber: 'M01',
      displayName: 'Medium',
      size: 'medium',
      heightCm: 30,
      widthCm: 40,
      depthCm: 50,
      maxWeightKg: 15,
      rowPosition: 2,
      columnPosition: 3,
      status: 'available',
    });
  });

  it('keeps a weight with a fraction, and a position of zero', () => {
    expect(parseLockerSpecs({ locker: locker({ maxWeightKg: 7.5, rowPosition: 0, columnPosition: 0 }) })).toMatchObject({ maxWeightKg: 7.5, rowPosition: 0, columnPosition: 0 });
  });

  it('shows numbers that are missing, negative, not finite or not numbers as unknown, never as zero', () => {
    const specs = parseLockerSpecs({ locker: locker({ heightCm: '30', widthCm: -1, depthCm: null, maxWeightKg: Number.NaN, rowPosition: 1.5, columnPosition: undefined }) });
    expect(specs).toMatchObject({ heightCm: null, widthCm: null, depthCm: null, maxWeightKg: null, rowPosition: null, columnPosition: null });
  });

  it('takes text that is missing or not text as empty, since it is only shown', () => {
    expect(parseLockerSpecs({ locker: locker({ lockerNumber: 12, displayName: null, size: undefined, status: 3 }) })).toMatchObject({ lockerNumber: '', displayName: '', size: '', status: '' });
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'x'],
    ['a list', [1]],
    ['no locker', {}],
    ['a locker that is null', { locker: null }],
    ['a locker that is text', { locker: 'M01' }],
  ])('refuses an answer with %s', (_name, data) => {
    const error = refusal(() => parseLockerSpecs(data));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502 });
  });
});
