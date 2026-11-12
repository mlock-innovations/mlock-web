import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchStationDetail } from '@/lib/stations/fetch-station-detail';
import { fakeApi } from '../money-flow/test-helpers';

describe('fetchStationDetail', () => {
  it('asks for the station with the login token', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { id: 's-1', name: 'Mall' } });
    const station = await fetchStationDetail(api, 'tok', 's-1');
    expect(get).toHaveBeenCalledWith('/api/v1/stations/s-1', 'tok');
    expect(station.name).toBe('Mall');
  });

  it('encodes the id so it can never change the path', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { id: 'x' } });
    await fetchStationDetail(api, 'tok', '../admin?x=1#y');
    expect(get).toHaveBeenCalledWith('/api/v1/stations/..%2Fadmin%3Fx%3D1%23y', 'tok');
  });

  it.each([
    ['nothing', undefined],
    ['no data', { success: true }],
    ['data that is not a station', { success: true, data: 'x' }],
    ['a station with no id', { success: true, data: { name: 'x' } }],
  ])('refuses %s', async (_label, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchStationDetail(api, 'tok', 's-1')).rejects.toBeInstanceOf(ApiError);
  });

  it('lets a failed request through unchanged', async () => {
    const { api, get } = fakeApi();
    const failure = new ApiError(500, 'down');
    get.mockRejectedValue(failure);
    await expect(fetchStationDetail(api, 'tok', 's-1')).rejects.toBe(failure);
  });
});
