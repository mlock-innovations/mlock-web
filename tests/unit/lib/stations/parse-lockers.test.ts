import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseLockers } from '@/lib/stations/parse-lockers';

const raw = {
  id: 'l-1',
  lockerNumber: 'A1',
  rowPosition: 1,
  columnPosition: 2,
  status: 'available',
  size: 'small',
  displayName: 'Small',
  heightCm: 30,
  widthCm: 40,
  depthCm: 50,
  maxWeightKg: 10,
};

describe('parseLockers', () => {
  it('reads a full locker', () => {
    expect(parseLockers({ lockers: [raw] })).toEqual([
      {
        id: 'l-1',
        lockerNumber: 'A1',
        rowPosition: 1,
        columnPosition: 2,
        status: 'available',
        size: 'small',
        displayName: 'Small',
        heightCm: 30,
        widthCm: 40,
        depthCm: 50,
        maxWeightKg: 10,
      },
    ]);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'x'],
    ['no lockers', {}],
    ['lockers that is not a list', { lockers: 'x' }],
    ['a bare list', [raw]],
  ])('refuses %s', (_l, data) => {
    expect(() => parseLockers(data)).toThrow(ApiError);
  });

  it('accepts an empty list', () => {
    expect(parseLockers({ lockers: [] })).toEqual([]);
  });

  it.each([['a missing id', undefined], ['an empty id', ''], ['a number id', 7], ['null', null]])('leaves out a locker with %s', (_l, id) => {
    expect(parseLockers({ lockers: [{ ...raw, id }, { ...raw, id: 'l-2' }] }).map((l) => l.id)).toEqual(['l-2']);
  });

  it('leaves out entries that are not objects', () => {
    expect(parseLockers({ lockers: ['x', null, 3, raw] })).toHaveLength(1);
  });

  it.each([
    ['available', 'available'],
    ['maintenance', 'maintenance'],
    ['held', 'unavailable'],
    ['in_use', 'unavailable'],
    ['occupied', 'unavailable'],
    ['offline', 'unavailable'],
    ['something_new', 'unavailable'],
    ['Available', 'unavailable'],
    ['', 'unavailable'],
    [null, 'unavailable'],
    [undefined, 'unavailable'],
  ])('reads the status %s as %s', (status, expected) => {
    expect(parseLockers({ lockers: [{ ...raw, status }] })[0]?.status).toBe(expected);
  });

  it('keeps the size exactly as the server named it', () => {
    expect(parseLockers({ lockers: [{ ...raw, size: 'xl' }] })[0]?.size).toBe('xl');
    expect(parseLockers({ lockers: [{ ...raw, size: 'Small' }] })[0]?.size).toBe('Small');
  });

  it('fills missing display fields with safe values', () => {
    const locker = parseLockers({ lockers: [{ id: 'l-9' }] })[0];
    expect(locker).toEqual({
      id: 'l-9',
      lockerNumber: '',
      rowPosition: 0,
      columnPosition: 0,
      status: 'unavailable',
      size: '',
      displayName: '',
      heightCm: null,
      widthCm: null,
      depthCm: null,
      maxWeightKg: null,
    });
  });

  it.each([['text', '30'], ['NaN', NaN], ['Infinity', Infinity], ['null', null]])('drops a %s dimension', (_l, value) => {
    const locker = parseLockers({ lockers: [{ ...raw, heightCm: value, maxWeightKg: value, rowPosition: value }] })[0];
    expect(locker?.heightCm).toBeNull();
    expect(locker?.maxWeightKg).toBeNull();
    expect(locker?.rowPosition).toBe(0);
  });
});
