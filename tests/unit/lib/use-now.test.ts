import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNow } from '@/lib/use-now';

const START = Date.parse('2026-01-01T00:00:00.000Z');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('useNow', () => {
  it('starts at the current time', () => {
    const { result } = renderHook(() => useNow(true));
    expect(result.current).toBe(START);
  });

  it('moves forward every second while active', () => {
    const { result } = renderHook(() => useNow(true));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current).toBe(START + 3000);
  });

  it('stands still while inactive', () => {
    const { result } = renderHook(() => useNow(false));
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current).toBe(START);
  });

  it('catches up straight away when it becomes active again', () => {
    const { result, rerender } = renderHook(({ active }) => useNow(active), {
      initialProps: { active: false },
    });
    act(() => {
      vi.advanceTimersByTime(3_600_000);
    });
    rerender({ active: true });
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(result.current).toBe(START + 3_600_000);
  });
});
