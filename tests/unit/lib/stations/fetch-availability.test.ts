import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchStationAvailability } from '@/lib/stations/fetch-availability';
import { fakeApi } from '../money-flow/test-helpers';

const answer = { success: true, data: { availability: { totalAvailable: 2, totalLockers: 5, sizes: [] } } };

describe('fetchStationAvailability', () => {
  it('asks for the station with the login token', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    const result = await fetchStationAvailability(api, 'tok', 's-1');
    expect(get).toHaveBeenCalledWith('/api/v1/lockers/availability?stationId=s-1', 'tok');
    expect(result.totalAvailable).toBe(2);
  });

  it('encodes the id so it cannot add other query values', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await fetchStationAvailability(api, 'tok', 'a&b=c');
    expect(get).toHaveBeenCalledWith('/api/v1/lockers/availability?stationId=a%26b%3Dc', 'tok');
  });

  it.each([
    ['nothing', undefined],
    ['no data', { success: true }],
    ['data without availability', { success: true, data: {} }],
  ])('refuses %s', async (_l, value) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(value);
    await expect(fetchStationAvailability(api, 'tok', 's-1')).rejects.toBeInstanceOf(ApiError);
  });

  it('lets a failed request through unchanged', async () => {
    const { api, get } = fakeApi();
    const failure = new ApiError(503, 'down');
    get.mockRejectedValue(failure);
    await expect(fetchStationAvailability(api, 'tok', 's-1')).rejects.toBe(failure);
  });
});
