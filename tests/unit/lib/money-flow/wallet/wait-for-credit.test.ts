import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { waitForTopupCredit } from '@/lib/money-flow/wallet/wait-for-credit';
import { fakeApi } from '../test-helpers';

const balance = (paise: number) => ({ success: true, data: { balance_paise: paise, is_locked: false, updated_at: 'x' } });
const instantSleep = () => vi.fn<(ms: number) => Promise<void>>(async () => undefined);

describe('waitForTopupCredit', () => {
  it('says yes as soon as the balance goes above what it was before', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValueOnce(balance(5000)).mockResolvedValueOnce(balance(15000));
    await expect(waitForTopupCredit(api, 'tok', 5000, { sleep: instantSleep() })).resolves.toBe(true);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('waits two seconds before each look', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(balance(15000));
    const sleep = instantSleep();
    await waitForTopupCredit(api, 'tok', 5000, { sleep });
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it('gives up after 15 looks, about 30 seconds', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(balance(5000));
    await expect(waitForTopupCredit(api, 'tok', 5000, { sleep: instantSleep() })).resolves.toBe(false);
    expect(get).toHaveBeenCalledTimes(15);
  });

  it('keeps looking after a look that failed', async () => {
    const { api, get } = fakeApi();
    get
      .mockRejectedValueOnce(new ApiError(0, 'offline', undefined, { isNetwork: true }))
      .mockResolvedValueOnce({ success: true, data: {} })
      .mockResolvedValueOnce(balance(15000));
    await expect(waitForTopupCredit(api, 'tok', 5000, { sleep: instantSleep() })).resolves.toBe(true);
  });

  it('hands each balance it sees to the caller so screens can show it', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(balance(15000));
    const onBalance = vi.fn<(balance: { balancePaise: number }) => void>();
    await waitForTopupCredit(api, 'tok', 5000, { sleep: instantSleep(), onBalance });
    expect(onBalance).toHaveBeenCalledWith(expect.objectContaining({ balancePaise: 15000 }));
  });

  it('stops looking when the screen is gone', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(balance(5000));
    await expect(waitForTopupCredit(api, 'tok', 5000, { sleep: instantSleep(), shouldStop: () => true })).resolves.toBe(false);
    expect(get).not.toHaveBeenCalled();
  });
});
