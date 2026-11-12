import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchLockers } from '@/lib/stations/fetch-lockers';
import { fakeApi } from '../money-flow/test-helpers';

describe('fetchLockers', () => {
  it('asks for the station with the login token', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { lockers: [{ id: 'l-1' }] } });
    const lockers = await fetchLockers(api, 'tok', 's-1');
    expect(get).toHaveBeenCalledWith('/api/v1/lockers?stationId=s-1', 'tok');
    expect(lockers).toHaveLength(1);
  });

  it('encodes the id so it cannot add other query values', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { lockers: [] } });
    await fetchLockers(api, 'tok', 'a&b=c');
    expect(get).toHaveBeenCalledWith('/api/v1/lockers?stationId=a%26b%3Dc', 'tok');
  });

  it.each([
    ['nothing', undefined],
    ['no data', { success: true }],
    ['data without lockers', { success: true, data: {} }],
  ])('refuses %s', async (_l, value) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(value);
    await expect(fetchLockers(api, 'tok', 's-1')).rejects.toBeInstanceOf(ApiError);
  });

  it('lets a failed request through unchanged', async () => {
    const { api, get } = fakeApi();
    const failure = new ApiError(500, 'down');
    get.mockRejectedValue(failure);
    await expect(fetchLockers(api, 'tok', 's-1')).rejects.toBe(failure);
  });
});
