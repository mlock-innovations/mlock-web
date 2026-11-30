import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchBookingCount, parseBookingCount } from '@/lib/bookings/booking-count';

describe('parseBookingCount', () => {
  it('reads a whole number', () => {
    expect(parseBookingCount({ count: 12 })).toBe(12);
    expect(parseBookingCount({ count: 0 })).toBe(0);
  });

  it('reads a count that arrives as plain digits in text', () => {
    expect(parseBookingCount({ count: '7' })).toBe(7);
    expect(parseBookingCount({ count: '0' })).toBe(0);
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 1e21, '', ' 3', '3 ', '1.5', '-2', 'abc', '12345678901234567890', null, undefined, true, {}, []])(
    'refuses a count of %j',
    (bad) => {
      expect(() => parseBookingCount({ count: bad })).toThrow(expect.objectContaining({ status: 502 }));
    },
  );

  it('refuses an answer with no count', () => {
    expect(() => parseBookingCount({})).toThrow(expect.objectContaining({ status: 502 }));
  });

  it.each([undefined, null, 'text', 7, []])('refuses an answer that is not an object (%s)', (bad) => {
    expect(() => parseBookingCount(bad)).toThrow(ApiError);
  });
});

describe('fetchBookingCount', () => {
  it('asks for the signed-in user\'s booking count and reads it', async () => {
    const get = vi.fn().mockResolvedValue({ success: true, data: { count: 41 } });
    await expect(fetchBookingCount({ get }, 'tok')).resolves.toBe(41);
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/count', 'tok');
  });

  it('refuses an empty answer', async () => {
    const get = vi.fn().mockResolvedValue(undefined);
    await expect(fetchBookingCount({ get }, 'tok')).rejects.toMatchObject({ status: 502 });
  });

  it('refuses an answer with the wrong shape', async () => {
    const get = vi.fn().mockResolvedValue({ success: true, data: { count: 'many' } });
    await expect(fetchBookingCount({ get }, 'tok')).rejects.toMatchObject({ status: 502 });
  });

  it('passes a failed request on unchanged', async () => {
    const failure = new ApiError(0, 'No connection', undefined, { isNetwork: true });
    const get = vi.fn().mockRejectedValue(failure);
    await expect(fetchBookingCount({ get }, 'tok')).rejects.toBe(failure);
  });
});
