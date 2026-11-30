import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSingleFlight } from '@/lib/use-single-flight';

afterEach(cleanup);

describe('useSingleFlight', () => {
  it('ignores a second call while the first is still running', async () => {
    const { result } = renderHook(() => useSingleFlight());
    let release: () => void = () => undefined;
    const action = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          release = () => resolve('done');
        }),
    );

    let first: Promise<string | undefined> = Promise.resolve(undefined);
    act(() => {
      first = result.current.run(action);
    });
    expect(result.current.isRunning).toBe(true);

    let second: string | undefined = 'unset';
    await act(async () => {
      second = await result.current.run(action);
    });
    expect(second).toBeUndefined();
    expect(action).toHaveBeenCalledTimes(1);

    await act(async () => {
      release();
      await first;
    });
    expect(result.current.isRunning).toBe(false);
  });

  it('hands back what the action returned', async () => {
    const { result } = renderHook(() => useSingleFlight());
    let value: number | undefined;
    await act(async () => {
      value = await result.current.run(async () => 42);
    });
    expect(value).toBe(42);
  });

  it('opens the lock again after the action fails, and passes the error on', async () => {
    const { result } = renderHook(() => useSingleFlight());
    await act(async () => {
      await expect(
        result.current.run(async () => {
          throw new Error('boom');
        }),
      ).rejects.toThrow('boom');
    });
    expect(result.current.isRunning).toBe(false);
    let value: string | undefined;
    await act(async () => {
      value = await result.current.run(async () => 'again');
    });
    expect(value).toBe('again');
  });
});
