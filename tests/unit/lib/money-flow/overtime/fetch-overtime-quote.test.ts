import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchOvertimeQuote } from '@/lib/money-flow/overtime/fetch-overtime-quote';
import { fakeApi } from '../test-helpers';

const quote = (amount: unknown) => ({
  success: true,
  data: { booking_id: 'b-1', overtime_amount_paise: amount, scheduled_end: '2026-11-09T03:11:20.783Z' },
});

describe('fetchOvertimeQuote', () => {
  it('asks the server for the current overtime amount of this booking, with the sign-in token', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(quote(2600));
    await fetchOvertimeQuote(api, 'tok', 'b-1');
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/b-1/overtime-quote', 'tok');
  });

  it('writes an unusual booking id safely into the address', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(quote(2600));
    await fetchOvertimeQuote(api, 'tok', 'b/1 x');
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/b%2F1%20x/overtime-quote', 'tok');
  });

  it('returns the amount the server says is owed now', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(quote(2600));
    await expect(fetchOvertimeQuote(api, 'tok', 'b-1')).resolves.toEqual({ kind: 'quote', amountPaise: 2600 });
  });

  it('returns 0 when nothing is owed any more', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(quote(0));
    await expect(fetchOvertimeQuote(api, 'tok', 'b-1')).resolves.toEqual({ kind: 'quote', amountPaise: 0 });
  });

  it.each([
    ['no answer', undefined],
    ['text instead of an answer', 'ok'],
    ['success false', { success: false, data: { overtime_amount_paise: 2600 } }],
    ['no data', { success: true }],
    ['data that is not an object', { success: true, data: 'x' }],
    ['an amount missing', { success: true, data: {} }],
    ['an amount as text', quote('2600')],
    ['a fractional amount', quote(26.5)],
    ['a negative amount', quote(-100)],
    ['an amount that is not a number', quote(null)],
  ])('is unavailable after %s', async (_label, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchOvertimeQuote(api, 'tok', 'b-1')).resolves.toEqual({ kind: 'unavailable' });
  });

  it.each([
    ['the connection drops', new ApiError(0, 'offline', undefined, { isNetwork: true })],
    ['the booking is not found', new ApiError(404, 'Booking not found', null, { code: 'BOOKING_NOT_FOUND' })],
    ['the server breaks', new ApiError(500, 'Boom', null, { code: 'INTERNAL' })],
    ['something unexpected is thrown', new Error('weird')],
  ])('is unavailable, and never throws, when %s', async (_label, error) => {
    const { api, get } = fakeApi();
    get.mockRejectedValue(error);
    await expect(fetchOvertimeQuote(api, 'tok', 'b-1')).resolves.toEqual({ kind: 'unavailable' });
  });
});
