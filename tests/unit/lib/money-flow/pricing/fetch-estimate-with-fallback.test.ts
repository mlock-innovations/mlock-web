import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchEstimateWithCouponFallback } from '@/lib/money-flow/pricing/fetch-estimate-with-fallback';
import { fakeApi } from '../test-helpers';

const answer = (couponCode: string | null) => ({
  success: true,
  data: {
    locker_size: 'medium',
    duration_minutes: 60,
    base_amount_paise: 3000,
    coupon_discount_paise: couponCode ? 500 : 0,
    coupon_code: couponCode,
    total_paise: couponCode ? 2500 : 3000,
  },
});
const plain = { lockerSize: 'medium', stationId: 'st-1', durationMinutes: 60, couponCode: null };
const withCoupon = { ...plain, couponCode: 'SAVE5' };
const badCoupon = () => new ApiError(400, 'Coupon expired', null, { code: 'INVALID_COUPON' });

describe('fetchEstimateWithCouponFallback', () => {
  it('asks once when there is no coupon', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer(null));
    const result = await fetchEstimateWithCouponFallback(api, 'tok', plain);
    expect(get).toHaveBeenCalledTimes(1);
    expect(result.estimate.totalPaise).toBe(3000);
    expect(result.rejectedCoupon).toBeNull();
  });

  it('asks once when the coupon is accepted', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer('SAVE5'));
    const result = await fetchEstimateWithCouponFallback(api, 'tok', withCoupon);
    expect(get).toHaveBeenCalledTimes(1);
    expect(result.estimate.couponCode).toBe('SAVE5');
    expect(result.rejectedCoupon).toBeNull();
  });

  it('when the server says the coupon is bad, asks again without it and reports the rejection', async () => {
    const { api, get } = fakeApi();
    get.mockRejectedValueOnce(badCoupon()).mockResolvedValueOnce(answer(null));
    const result = await fetchEstimateWithCouponFallback(api, 'tok', withCoupon);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0]?.[0]).toContain('couponCode=SAVE5');
    expect(get.mock.calls[1]?.[0]).not.toContain('couponCode');
    expect(result.estimate.totalPaise).toBe(3000);
    expect(result.estimate.couponCode).toBeNull();
    expect(result.rejectedCoupon).toEqual({ code: 'SAVE5', message: 'Coupon expired' });
  });

  it('uses fixed words when the server gave none', async () => {
    const { api, get } = fakeApi();
    get.mockRejectedValueOnce(new ApiError(400, '', null, { code: 'INVALID_COUPON' })).mockResolvedValueOnce(answer(null));
    const result = await fetchEstimateWithCouponFallback(api, 'tok', withCoupon);
    expect(result.rejectedCoupon?.message).toBe('This coupon code is invalid or has expired.');
  });

  it('does not hide any other failure behind the plain price', async () => {
    const { api, get } = fakeApi();
    const failure = new ApiError(0, 'offline', null, { isNetwork: true });
    get.mockRejectedValue(failure);
    await expect(fetchEstimateWithCouponFallback(api, 'tok', withCoupon)).rejects.toBe(failure);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('passes a bad-coupon error through when no coupon was asked for', async () => {
    const { api, get } = fakeApi();
    const failure = badCoupon();
    get.mockRejectedValue(failure);
    await expect(fetchEstimateWithCouponFallback(api, 'tok', plain)).rejects.toBe(failure);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('fails if the plain price cannot be had either', async () => {
    const { api, get } = fakeApi();
    const second = new ApiError(500, 'down');
    get.mockRejectedValueOnce(badCoupon()).mockRejectedValueOnce(second);
    await expect(fetchEstimateWithCouponFallback(api, 'tok', withCoupon)).rejects.toBe(second);
  });
});
