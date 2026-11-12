import { describe, expect, it } from 'vitest';
import { settledData } from '@/lib/settled-data';

describe('settledData', () => {
  it('gives the answer once it is settled', () => {
    expect(settledData({ data: { a: 1 }, isFetching: false, isError: false })).toEqual({ a: 1 });
  });
  it('keeps answers that look empty, such as 0, false and empty text', () => {
    expect(settledData({ data: 0, isFetching: false, isError: false })).toBe(0);
    expect(settledData({ data: false, isFetching: false, isError: false })).toBe(false);
    expect(settledData({ data: '', isFetching: false, isError: false })).toBe('');
  });
  it('has no answer before one has arrived', () => {
    expect(settledData({ data: undefined, isFetching: false, isError: false })).toBeNull();
    expect(settledData({ data: undefined, isFetching: true, isError: false })).toBeNull();
  });
  it('does not trust an old answer while a new one is being fetched', () => {
    expect(settledData({ data: 5, isFetching: true, isError: false })).toBeNull();
  });
  it('does not trust an old answer when the latest attempt failed', () => {
    expect(settledData({ data: 5, isFetching: false, isError: true })).toBeNull();
  });
});
