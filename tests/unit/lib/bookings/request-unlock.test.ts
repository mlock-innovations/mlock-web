import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { requestUnlock } from '@/lib/bookings/request-unlock';
import { fakeApi } from '../money-flow/test-helpers';

describe('requestUnlock', () => {
  it('asks the server to unlock the door of this booking only', async () => {
    const { api, post } = fakeApi();
    post.mockResolvedValue({ success: true });
    await expect(requestUnlock(api, 'tok', 'b 1/2')).resolves.toEqual({ kind: 'requested' });
    expect(post).toHaveBeenCalledWith('/api/v1/locker-control/bookings/b%201%2F2/unlock', undefined, 'tok');
  });

  it('reports a clear refusal from the server as a failure whose outcome is known', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(409, 'The door is already open', undefined, { code: 'DOOR_OPEN' }));
    const outcome = await requestUnlock(api, 'tok', 'b-1');
    expect(outcome).toMatchObject({ kind: 'failed', failure: { kind: 'server', code: 'DOOR_OPEN', outcomeUnknown: false } });
  });

  it('says the outcome is unknown when the connection dropped, because the door may already be opening', async () => {
    const { api, post } = fakeApi();
    post.mockRejectedValue(new ApiError(0, 'offline', undefined, { code: 'NETWORK_UNAVAILABLE', isNetwork: true }));
    const outcome = await requestUnlock(api, 'tok', 'b-1');
    expect(outcome).toMatchObject({ kind: 'failed', failure: { kind: 'connection-dropped', outcomeUnknown: true } });
  });
});
