import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchPriceEstimate } from '@/lib/money-flow/pricing/fetch-estimate';
import { fakeApi } from '../test-helpers';

const answer = {
  success: true,
  data: {
    locker_size: 'medium',
    duration_minutes: 60,
    base_amount_paise: 3000,
    coupon_discount_paise: 0,
    coupon_code: null,
    total_paise: 3000,
  },
};
const request = { lockerSize: 'medium', stationId: 'st-1', durationMinutes: 60, couponCode: null };

describe('fetchPriceEstimate', () => {
  it('asks the way the phone app does, without a coupon', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    const estimate = await fetchPriceEstimate(api, 'tok', request);
    expect(get).toHaveBeenCalledWith(
      '/api/v1/bookings/estimate?lockerSize=medium&stationId=st-1&durationMinutes=60',
      'tok',
    );
    expect(estimate.totalPaise).toBe(3000);
  });

  it('adds the coupon when there is one', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await fetchPriceEstimate(api, 'tok', { ...request, couponCode: 'SAVE 5&X' });
    expect(get).toHaveBeenCalledWith(
      '/api/v1/bookings/estimate?lockerSize=medium&stationId=st-1&durationMinutes=60&couponCode=SAVE+5%26X',
      'tok',
    );
  });

  it('refuses an answer it cannot read', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: {} });
    await expect(fetchPriceEstimate(api, 'tok', request)).rejects.toBeInstanceOf(ApiError);
  });

  it('lets a failed request through, with its error code, so a bad coupon can be told apart', async () => {
    const { api, get } = fakeApi();
    const failure = new ApiError(400, 'Coupon expired', null, { code: 'INVALID_COUPON' });
    get.mockRejectedValue(failure);
    await expect(fetchPriceEstimate(api, 'tok', request)).rejects.toBe(failure);
  });
});
