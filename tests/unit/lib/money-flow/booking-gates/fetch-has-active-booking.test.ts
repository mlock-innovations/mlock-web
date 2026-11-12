import { describe, expect, it } from 'vitest';
import { fetchHasActiveBooking } from '@/lib/money-flow/booking-gates/fetch-gate-checks';
import { fakeApi } from '../test-helpers';

// An unpaid (pending) booking must not stop the customer starting a new one: the server replaces it.
// A paid booking (confirmed or active) still blocks. A status we cannot read keeps blocking, as before.

const answer = (booking: Record<string, unknown> | null) => ({ success: true, data: booking });

describe('fetchHasActiveBooking', () => {
  it('does not block on a booking that is only waiting for payment', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer({ id: 'b-1', status: 'pending' }));
    await expect(fetchHasActiveBooking(api, 'tok')).resolves.toBe(false);
  });

  it.each(['confirmed', 'active'])('still blocks on a %s booking: it is paid', async (status) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer({ id: 'b-1', status }));
    await expect(fetchHasActiveBooking(api, 'tok')).resolves.toBe(true);
  });

  it('says no when there is no booking at all', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer(null));
    await expect(fetchHasActiveBooking(api, 'tok')).resolves.toBe(false);
  });

  it('keeps blocking when the status is missing, because the booking cannot be called unpaid on a guess', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer({ id: 'b-1' }));
    await expect(fetchHasActiveBooking(api, 'tok')).resolves.toBe(true);
  });

  it('throws, so the answer is "not known", when the response cannot be read', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true });
    await expect(fetchHasActiveBooking(api, 'tok')).rejects.toBeDefined();
  });
});
