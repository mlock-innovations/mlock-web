import { describe, expect, it, vi } from 'vitest';
import { waitForCheckoutStarted } from '@/lib/money-flow/overtime/wait-for-checkout';
import { fakeApi } from '../test-helpers';

const booking = (fields: Record<string, unknown>) => ({ success: true, data: { booking: fields } });
const sleep = vi.fn<(ms: number) => Promise<void>>(async () => undefined);

describe('waitForCheckoutStarted', () => {
  it('is true once the booking is completed', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(booking({ status: 'completed' }));
    await expect(waitForCheckoutStarted(api, 'tok', 'b-1', { sleep })).resolves.toBe(true);
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/b-1', 'tok');
  });

  it('is true once checkout has been requested', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValueOnce(booking({ status: 'active', checkout_requested_at: null }));
    get.mockResolvedValueOnce(booking({ status: 'active', checkout_requested_at: '2026-11-02T10:00:00Z' }));
    await expect(waitForCheckoutStarted(api, 'tok', 'b-1', { sleep })).resolves.toBe(true);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('gives up after 15 looks', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(booking({ status: 'active', checkout_requested_at: null }));
    await expect(waitForCheckoutStarted(api, 'tok', 'b-1', { sleep })).resolves.toBe(false);
    expect(get).toHaveBeenCalledTimes(15);
  });

  it.each([['an unreadable answer', 'oops'], ['no booking', { success: true, data: {} }]])('does not count %s as done', async (_label, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(waitForCheckoutStarted(api, 'tok', 'b-1', { sleep })).resolves.toBe(false);
  });

  it('keeps looking after a look that fails', async () => {
    const { api, get } = fakeApi();
    get.mockRejectedValueOnce(new Error('network'));
    get.mockResolvedValueOnce(booking({ status: 'completed' }));
    await expect(waitForCheckoutStarted(api, 'tok', 'b-1', { sleep })).resolves.toBe(true);
  });

  it('stops looking once the screen is gone', async () => {
    const { api, get } = fakeApi();
    await expect(waitForCheckoutStarted(api, 'tok', 'b-1', { sleep, shouldStop: () => true })).resolves.toBe(false);
    expect(get).not.toHaveBeenCalled();
  });
});
