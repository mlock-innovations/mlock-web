import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSkeletonVisible } from '@/lib/use-skeleton-visible';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function setup(loading: boolean) {
  return renderHook(({ isLoading }) => useSkeletonVisible(isLoading), {
    initialProps: { isLoading: loading },
  });
}

describe('useSkeletonVisible', () => {
  it('stays hidden until loading has lasted 150ms', () => {
    const { result } = setup(true);
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(149);
    });
    expect(result.current).toBe(false);
  });

  it('shows once loading has lasted 150ms', () => {
    const { result } = setup(true);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe(true);
  });

  it('hides again the moment loading ends', () => {
    const { result, rerender } = setup(true);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current).toBe(true);
    rerender({ isLoading: false });
    expect(result.current).toBe(false);
  });

  it('waits the full delay again when a new load starts', () => {
    const { result, rerender } = setup(true);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    rerender({ isLoading: false });
    rerender({ isLoading: true });
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(149);
    });
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });
});
