import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchDurationLimits } from '@/lib/money-flow/pricing/fetch-duration-limits';
import { parseDurationLimits } from '@/lib/money-flow/pricing/parse-duration-limits';
import { fakeApi } from '../test-helpers';

describe('parseDurationLimits', () => {
  it('reads the limits', () => {
    expect(parseDurationLimits({ min_duration_minutes: 30, max_duration_minutes: 1440 })).toEqual({
      minMinutes: 30,
      maxMinutes: 1440,
    });
  });

  it('accepts equal limits', () => {
    expect(parseDurationLimits({ min_duration_minutes: 60, max_duration_minutes: 60 })).toEqual({
      minMinutes: 60,
      maxMinutes: 60,
    });
  });

  it.each([
    ['nothing', null],
    ['no minimum', { max_duration_minutes: 60 }],
    ['no maximum', { min_duration_minutes: 30 }],
    ['a minimum of 0', { min_duration_minutes: 0, max_duration_minutes: 60 }],
    ['limits as text', { min_duration_minutes: '30', max_duration_minutes: '60' }],
    ['a minimum above the maximum', { min_duration_minutes: 120, max_duration_minutes: 60 }],
  ])('refuses %s', (_label, data) => {
    expect(() => parseDurationLimits(data)).toThrow(ApiError);
  });
});

describe('fetchDurationLimits', () => {
  it('asks for the limits of this locker size at this station, with the login token', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { min_duration_minutes: 30, max_duration_minutes: 480 } });
    await expect(fetchDurationLimits(api, 'tok', { lockerSize: 'small', stationId: 'st-1' })).resolves.toEqual({
      minMinutes: 30,
      maxMinutes: 480,
    });
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/duration-limits?lockerSize=small&stationId=st-1', 'tok');
  });

  it('refuses an answer it cannot read', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(undefined);
    await expect(fetchDurationLimits(api, 'tok', { lockerSize: 'small', stationId: 'st-1' })).rejects.toBeInstanceOf(ApiError);
  });
});
