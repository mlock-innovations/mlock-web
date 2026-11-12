import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchBookingDetail, fetchLockerSpecs } from '@/lib/bookings/fetch-booking-detail';
import { bookingDetailKey, lockerSpecsKey } from '@/lib/bookings/query-keys';
import { fakeApi } from '../money-flow/test-helpers';

const booking = {
  id: 'b-1',
  invoice_number: 'MLK-1',
  status: 'completed',
  amount_paise: 6000,
  final_amount_paise: 6000,
  station_id: 's-1',
  locker_id: 'l-1',
};

describe('fetchBookingDetail', () => {
  it('asks for this booking only, with the id encoded and the login token, and reads booking and events', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { booking, events: [] } });
    const detail = await fetchBookingDetail(api, 'tok', 'b 1');
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/b%201', 'tok');
    expect(detail.booking).toMatchObject({ id: 'b-1', finalAmountPaise: 6000 });
    expect(detail.events).toEqual([]);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'x'],
    ['an answer with no data at all', { success: true }],
    ['data that is not a booking', { success: true, data: 'x' }],
    ['data with no booking', { success: true, data: { events: [] } }],
    ['a booking with an amount that is not money', { success: true, data: { booking: { ...booking, final_amount_paise: 'free' }, events: [] } }],
  ])('refuses %s', async (_name, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchBookingDetail(api, 'tok', 'b-1')).rejects.toBeInstanceOf(ApiError);
  });
});

describe('fetchLockerSpecs', () => {
  it('asks for this locker only and reads its facts', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { locker: { lockerNumber: 'M01', displayName: 'Medium', size: 'medium', heightCm: 30, status: 'available' } } });
    const specs = await fetchLockerSpecs(api, 'tok', 'l-1');
    expect(get).toHaveBeenCalledWith('/api/v1/lockers/l-1', 'tok');
    expect(specs).toMatchObject({ lockerNumber: 'M01', heightCm: 30, widthCm: null });
  });

  it.each([
    ['nothing', undefined],
    ['an answer with no data', { success: true }],
    ['data with no locker', { success: true, data: {} }],
  ])('refuses %s', async (_name, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchLockerSpecs(api, 'tok', 'l-1')).rejects.toBeInstanceOf(ApiError);
  });
});

describe('cache names for the detail page', () => {
  it('are their own typed entries, apart from the older pages and from the active screen', () => {
    expect(bookingDetailKey('b-1')).toEqual(['booking-detail', 'parsed', 'b-1']);
    expect(lockerSpecsKey('l-1')).toEqual(['locker-specs', 'parsed', 'l-1']);
  });
});
