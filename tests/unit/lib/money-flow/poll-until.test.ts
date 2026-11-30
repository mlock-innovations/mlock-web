import { describe, expect, it, vi } from 'vitest';
import { pollUntil } from '@/lib/money-flow/poll-until';

const instantSleep = () => vi.fn<(ms: number) => Promise<void>>(async () => undefined);

describe('pollUntil', () => {
  it('returns true as soon as the check passes', async () => {
    const check = vi.fn<() => Promise<boolean>>().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const sleep = instantSleep();
    await expect(pollUntil(check, { attempts: 5, intervalMs: 2000, sleep })).resolves.toBe(true);
    expect(check).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it('gives up after the allowed number of attempts', async () => {
    const check = vi.fn<() => Promise<boolean>>().mockResolvedValue(false);
    await expect(pollUntil(check, { attempts: 3, intervalMs: 10, sleep: instantSleep() })).resolves.toBe(false);
    expect(check).toHaveBeenCalledTimes(3);
  });

  it('treats a failing check as not conclusive and keeps going', async () => {
    const check = vi.fn<() => Promise<boolean>>().mockRejectedValueOnce(new Error('blip')).mockResolvedValueOnce(true);
    await expect(pollUntil(check, { attempts: 3, intervalMs: 10, sleep: instantSleep() })).resolves.toBe(true);
    expect(check).toHaveBeenCalledTimes(2);
  });

  it('waits before the very first check', async () => {
    const order: string[] = [];
    const sleep = vi.fn(async () => {
      order.push('sleep');
    });
    const check = vi.fn(async () => {
      order.push('check');
      return true;
    });
    await pollUntil(check, { attempts: 2, intervalMs: 10, sleep });
    expect(order).toEqual(['sleep', 'check']);
  });

  it('stops at once when told to, without checking', async () => {
    const check = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    await expect(
      pollUntil(check, { attempts: 3, intervalMs: 10, sleep: instantSleep(), shouldStop: () => true }),
    ).resolves.toBe(false);
    expect(check).not.toHaveBeenCalled();
  });

  it('stops after waiting if told to while it slept', async () => {
    const check = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    const shouldStop = vi.fn<() => boolean>().mockReturnValueOnce(false).mockReturnValue(true);
    await expect(pollUntil(check, { attempts: 3, intervalMs: 10, sleep: instantSleep(), shouldStop })).resolves.toBe(false);
    expect(check).not.toHaveBeenCalled();
  });

  it('does nothing with zero attempts', async () => {
    const check = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    await expect(pollUntil(check, { attempts: 0, intervalMs: 10, sleep: instantSleep() })).resolves.toBe(false);
    expect(check).not.toHaveBeenCalled();
  });
});
