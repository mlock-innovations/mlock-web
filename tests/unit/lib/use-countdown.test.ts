import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCountdown } from '@/lib/use-countdown';

describe('useCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts at zero', () => {
    const { result } = renderHook(() => useCountdown());
    expect(result.current.secondsLeft).toBe(0);
  });

  it('shows the full time as soon as it is started', () => {
    const { result } = renderHook(() => useCountdown());
    act(() => {
      result.current.start(30);
    });
    expect(result.current.secondsLeft).toBe(30);
  });

  it('counts down one second at a time', () => {
    const { result } = renderHook(() => useCountdown());
    act(() => {
      result.current.start(30);
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.secondsLeft).toBe(29);
    act(() => {
      vi.advanceTimersByTime(9000);
    });
    expect(result.current.secondsLeft).toBe(20);
  });

  it('stops at zero and leaves no timer running', () => {
    const { result } = renderHook(() => useCountdown());
    act(() => {
      result.current.start(3);
    });
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(result.current.secondsLeft).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('starts over when started again', () => {
    const { result } = renderHook(() => useCountdown());
    act(() => {
      result.current.start(30);
    });
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    act(() => {
      result.current.start(30);
    });
    expect(result.current.secondsLeft).toBe(30);
  });

  it('treats a start of zero as finished', () => {
    const { result } = renderHook(() => useCountdown());
    act(() => {
      result.current.start(30);
    });
    act(() => {
      result.current.start(0);
    });
    expect(result.current.secondsLeft).toBe(0);
  });

  it('follows the real clock when the browser slows its timers down in a background tab', () => {
    const { result } = renderHook(() => useCountdown());
    act(() => {
      result.current.start(30);
    });
    act(() => {
      vi.setSystemTime(Date.now() + 20_000);
      vi.advanceTimersByTime(250);
    });
    expect(result.current.secondsLeft).toBe(10);
  });

  it('leaves no timer behind when the screen goes away', () => {
    const { result, unmount } = renderHook(() => useCountdown());
    act(() => {
      result.current.start(30);
    });
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
