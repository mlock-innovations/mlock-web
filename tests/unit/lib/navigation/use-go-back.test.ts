import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGoBack } from '@/lib/navigation/use-go-back';

const { router } = vi.hoisted(() => ({ router: { back: vi.fn(), push: vi.fn() } }));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
}));

function setHistoryLength(length: number): void {
  Object.defineProperty(window.history, 'length', { configurable: true, value: length });
}

beforeEach(() => {
  router.back.mockClear();
  router.push.mockClear();
});

afterEach(() => {
  Reflect.deleteProperty(window.history, 'length');
});

describe('useGoBack', () => {
  it('goes back one page when there is a page to go back to', () => {
    setHistoryLength(2);
    const { result } = renderHook(() => useGoBack('/profile'));
    result.current();
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('goes to the fallback page when this is the first page opened', () => {
    setHistoryLength(1);
    const { result } = renderHook(() => useGoBack('/profile'));
    result.current();
    expect(router.push).toHaveBeenCalledWith('/profile');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('goes to the fallback page when there is no history at all', () => {
    setHistoryLength(0);
    const { result } = renderHook(() => useGoBack('/bookings'));
    result.current();
    expect(router.push).toHaveBeenCalledWith('/bookings');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('gives back the same function on every render, so it is safe in effects', () => {
    setHistoryLength(2);
    const { result, rerender } = renderHook(() => useGoBack('/profile'));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
