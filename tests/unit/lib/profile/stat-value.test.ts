import { describe, expect, it } from 'vitest';
import { chipValue } from '@/lib/profile/stat-value';

const show = (value: number): string => `n=${value}`;

describe('chipValue', () => {
  it('is loading while the answer has not arrived', () => {
    expect(chipValue({ isLoading: true, isError: false, data: undefined }, show)).toEqual({ kind: 'loading' });
  });

  it('is loading even if an old failure is still recorded', () => {
    expect(chipValue({ isLoading: true, isError: true, data: undefined }, show)).toEqual({ kind: 'loading' });
  });

  it('is failed when the request failed', () => {
    expect(chipValue({ isLoading: false, isError: true, data: undefined }, show)).toEqual({ kind: 'failed' });
  });

  it('is failed when there is no answer at all, even without an error', () => {
    expect(chipValue({ isLoading: false, isError: false, data: undefined }, show)).toEqual({ kind: 'failed' });
  });

  it('shows the formatted value when there is an answer', () => {
    expect(chipValue({ isLoading: false, isError: false, data: 12 }, show)).toEqual({ kind: 'ready', text: 'n=12' });
  });

  it('treats zero as a real answer, not a missing one', () => {
    expect(chipValue({ isLoading: false, isError: false, data: 0 }, show)).toEqual({ kind: 'ready', text: 'n=0' });
  });

  it('is failed when a later refresh fails, so money is never shown quietly out of date', () => {
    expect(chipValue({ isLoading: false, isError: true, data: 5 }, show)).toEqual({ kind: 'failed' });
  });
});
