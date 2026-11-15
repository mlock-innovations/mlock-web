import { describe, expect, it } from 'vitest';
import { toCheck } from '@/lib/stations/query-check';

describe('toCheck', () => {
  it('is yes for a settled true', () => {
    expect(toCheck({ data: true, isFetching: false, isError: false })).toBe('yes');
  });
  it('is no for a settled false', () => {
    expect(toCheck({ data: false, isFetching: false, isError: false })).toBe('no');
  });
  it('is unknown before there is any answer', () => {
    expect(toCheck({ data: undefined, isFetching: true, isError: false })).toBe('unknown');
    expect(toCheck({ data: undefined, isFetching: false, isError: false })).toBe('unknown');
  });
  it.each([[true], [false]])('does not trust an old answer (%s) while it is being asked again', (data) => {
    expect(toCheck({ data, isFetching: true, isError: false })).toBe('unknown');
  });
  it.each([[true], [false]])('does not trust an old answer (%s) when the last attempt failed', (data) => {
    expect(toCheck({ data, isFetching: false, isError: true })).toBe('unknown');
  });
});
