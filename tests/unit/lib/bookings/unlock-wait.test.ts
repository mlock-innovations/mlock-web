import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UNLOCK_WAIT_MS, createUnlockWait } from '@/lib/bookings/unlock-wait';

describe('createUnlockWait', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('waits 30 seconds for the door to report, then gives up and says so once', () => {
    const onTimeout = vi.fn();
    const wait = createUnlockWait(onTimeout);
    wait.begin();
    expect(wait.isWaiting()).toBe(true);
    vi.advanceTimersByTime(UNLOCK_WAIT_MS - 1);
    expect(onTimeout).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onTimeout).toHaveBeenCalledTimes(1);
    expect(wait.isWaiting()).toBe(false);
  });

  it('stops waiting, and never times out, once the door has reported', () => {
    const onTimeout = vi.fn();
    const wait = createUnlockWait(onTimeout);
    wait.begin();
    wait.finish();
    expect(wait.isWaiting()).toBe(false);
    vi.advanceTimersByTime(UNLOCK_WAIT_MS * 2);
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it('starts the 30 seconds again when begun again', () => {
    const onTimeout = vi.fn();
    const wait = createUnlockWait(onTimeout);
    wait.begin();
    vi.advanceTimersByTime(20_000);
    wait.begin();
    vi.advanceTimersByTime(20_000);
    expect(onTimeout).not.toHaveBeenCalled();
    vi.advanceTimersByTime(10_000);
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  it('does nothing after the screen has gone', () => {
    const onTimeout = vi.fn();
    const wait = createUnlockWait(onTimeout);
    wait.begin();
    wait.dispose();
    vi.advanceTimersByTime(UNLOCK_WAIT_MS * 2);
    expect(onTimeout).not.toHaveBeenCalled();
  });
});
