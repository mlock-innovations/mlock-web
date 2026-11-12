import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchHasActiveBooking, fetchHasPendingDue } from '@/lib/money-flow/booking-gates/fetch-gate-checks';
import { fakeApi } from '../test-helpers';

describe('fetchHasActiveBooking', () => {
  it('asks the server for the active booking, with the login token', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: null });
    await fetchHasActiveBooking(api, 'tok');
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/active', 'tok');
  });

  it('is false when there is no booking', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: null });
    await expect(fetchHasActiveBooking(api, 'tok')).resolves.toBe(false);
  });

  it.each([['active'], ['confirmed']])('is true for a %s booking: it is paid', async (status) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { id: 'b-1', status } });
    await expect(fetchHasActiveBooking(api, 'tok')).resolves.toBe(true);
  });

  it('is false for a booking that is only waiting for payment: the server replaces it when a new booking starts', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { id: 'b-1', status: 'pending' } });
    await expect(fetchHasActiveBooking(api, 'tok')).resolves.toBe(false);
  });

  it.each([
    ['nothing', undefined],
    ['no data', { success: true }],
    ['data that is not a booking', { success: true, data: 'x' }],
    ['a booking with no id', { success: true, data: { status: 'active' } }],
  ])('refuses %s, so it is "not known" and never "no"', async (_label, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchHasActiveBooking(api, 'tok')).rejects.toBeInstanceOf(ApiError);
  });
});

describe('fetchHasPendingDue', () => {
  it('asks the server for the outstanding charge, with the login token', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { due: null } });
    await fetchHasPendingDue(api, 'tok');
    expect(get).toHaveBeenCalledWith('/api/v1/wallet/dues', 'tok');
  });

  it('is false when there is no charge', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { due: null } });
    await expect(fetchHasPendingDue(api, 'tok')).resolves.toBe(false);
  });

  it('is true when there is a charge', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { due: { id: 'd-1' } } });
    await expect(fetchHasPendingDue(api, 'tok')).resolves.toBe(true);
  });

  it.each([
    ['nothing', undefined],
    ['no data', { success: true }],
    ['data with no due', { success: true, data: {} }],
    ['a due that is not an object', { success: true, data: { due: 'x' } }],
    ['a due with no id', { success: true, data: { due: {} } }],
  ])('refuses %s', async (_label, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchHasPendingDue(api, 'tok')).rejects.toBeInstanceOf(ApiError);
  });
});
