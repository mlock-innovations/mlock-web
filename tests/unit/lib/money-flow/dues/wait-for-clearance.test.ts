import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { waitForDueClearance } from '@/lib/money-flow/dues/wait-for-clearance';
import type { DuesHistory } from '@/lib/money-flow/dues/types';
import { fakeApi } from '../test-helpers';
import { rawDue, rawHistory } from './fixtures';

const pendingHistory = () => rawHistory([rawDue({ id: 'd1', status: 'pending' })]);
const clearedHistory = () => rawHistory([rawDue({ id: 'd1', status: 'cleared' })]);
const instantSleep = () => vi.fn<(ms: number) => Promise<void>>(async () => undefined);

describe('waitForDueClearance', () => {
  it('says yes once the charge is no longer pending', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValueOnce(pendingHistory()).mockResolvedValueOnce(clearedHistory());
    await expect(waitForDueClearance(api, 'tok', 'd1', { sleep: instantSleep() })).resolves.toBe(true);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('counts a waived charge as done too', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(rawHistory([rawDue({ id: 'd1', status: 'waived' })]));
    await expect(waitForDueClearance(api, 'tok', 'd1', { sleep: instantSleep() })).resolves.toBe(true);
  });

  it('gives up after 15 looks, about 30 seconds', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(pendingHistory());
    await expect(waitForDueClearance(api, 'tok', 'd1', { sleep: instantSleep() })).resolves.toBe(false);
    expect(get).toHaveBeenCalledTimes(15);
  });

  it('does not count a different charge being cleared', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(rawHistory([rawDue({ id: 'other', status: 'cleared' }), rawDue({ id: 'd1', status: 'pending' })]));
    await expect(waitForDueClearance(api, 'tok', 'd1', { sleep: instantSleep() })).resolves.toBe(false);
  });

  it('keeps looking after a look that failed', async () => {
    const { api, get } = fakeApi();
    get
      .mockRejectedValueOnce(new ApiError(0, 'offline', undefined, { isNetwork: true }))
      .mockResolvedValueOnce({ success: true, data: {} })
      .mockResolvedValueOnce(clearedHistory());
    await expect(waitForDueClearance(api, 'tok', 'd1', { sleep: instantSleep() })).resolves.toBe(true);
  });

  it('hands each fresh list to the caller so screens can show it', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(clearedHistory());
    const onHistory = vi.fn<(history: DuesHistory) => void>();
    await waitForDueClearance(api, 'tok', 'd1', { sleep: instantSleep(), onHistory });
    expect(onHistory).toHaveBeenCalledTimes(1);
    expect(onHistory.mock.calls[0]?.[0].dues[0]?.status).toBe('cleared');
  });

  it('stops looking when the screen is gone', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(pendingHistory());
    await expect(waitForDueClearance(api, 'tok', 'd1', { sleep: instantSleep(), shouldStop: () => true })).resolves.toBe(false);
    expect(get).not.toHaveBeenCalled();
  });
});
