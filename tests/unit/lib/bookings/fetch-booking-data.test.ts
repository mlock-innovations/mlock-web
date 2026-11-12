import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchActiveBooking, fetchBookingTimeline, fetchHistoryPage, fetchLockerDetail, HISTORY_PAGE_SIZE } from '@/lib/bookings/fetch-booking-data';
import { fakeApi } from '../money-flow/test-helpers';

const NOW = Date.parse('2026-11-03T10:00:00.000Z');

const activeRow = {
  id: 'b-1',
  invoice_number: 'MLK-1',
  status: 'active',
  scheduled_end: '2026-11-03T10:55:00.000Z',
  actual_start: '2026-11-03T09:56:00.000Z',
  duration_minutes: 60,
  final_amount_paise: 6000,
  payment_gateway: 'wallet',
  station_id: 's-1',
  locker_id: 'l-1',
  door_status: 'closed',
  door_ever_opened: false,
  server_time: '2026-11-03T10:00:05.000Z',
};

describe('fetchActiveBooking', () => {
  it('asks for the current booking with the login token and reads it', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: activeRow });
    const booking = await fetchActiveBooking(api, 'tok', NOW);
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/active', 'tok');
    expect(booking).toMatchObject({ id: 'b-1', status: 'active', serverOffsetMs: 5000 });
  });

  it('says "no booking" only when the server clearly says so', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: null });
    await expect(fetchActiveBooking(api, 'tok', NOW)).resolves.toBeNull();
  });

  it('treats a booking waiting for payment as no booking', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { ...activeRow, status: 'pending' } });
    await expect(fetchActiveBooking(api, 'tok', NOW)).resolves.toBeNull();
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'x'],
    ['an answer with no data at all', { success: true }],
    ['data that is not a booking', { success: true, data: 'x' }],
    ['a booking with an unreadable door state', { success: true, data: { ...activeRow, door_status: 'ajar' } }],
  ])('refuses %s instead of taking it for "no booking"', async (_name, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchActiveBooking(api, 'tok', NOW)).rejects.toBeInstanceOf(ApiError);
  });
});

describe('fetchBookingTimeline', () => {
  it('asks for this booking only, with the id encoded, and returns its events', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { booking: {}, events: [{ id: 'e-1', event_type: 'door_opened', created_at: '2026-11-03T10:00:00.000Z' }] } });
    const events = await fetchBookingTimeline(api, 'tok', 'b 1/2');
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/b%201%2F2', 'tok');
    expect(events.map((e) => e.id)).toEqual(['e-1']);
  });

  it.each([
    ['nothing', undefined],
    ['no data', { success: true }],
    ['no list of events', { success: true, data: { booking: {} } }],
  ])('refuses %s', async (_name, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchBookingTimeline(api, 'tok', 'b-1')).rejects.toBeInstanceOf(ApiError);
  });
});

describe('fetchHistoryPage', () => {
  it('asks for ten at a time from the given place and reads the page', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { bookings: [{ id: 'h-1', status: 'completed', scheduled_start: '2026-11-02T09:00:00.000Z' }], limit: 10, offset: 20 } });
    const page = await fetchHistoryPage(api, 'tok', 20);
    expect(HISTORY_PAGE_SIZE).toBe(10);
    expect(get).toHaveBeenCalledWith('/api/v1/bookings/history?limit=10&offset=20', 'tok');
    expect(page.offset).toBe(20);
    expect(page.bookings.map((b) => b.id)).toEqual(['h-1']);
  });

  it('keeps its place when the server leaves the offset out', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { bookings: [] } });
    await expect(fetchHistoryPage(api, 'tok', 30)).resolves.toMatchObject({ limit: 10, offset: 30 });
  });

  it.each([
    ['nothing', undefined],
    ['no data', { success: true }],
    ['no list of bookings', { success: true, data: {} }],
  ])('refuses %s', async (_name, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchHistoryPage(api, 'tok', 0)).rejects.toBeInstanceOf(ApiError);
  });
});

describe('fetchLockerDetail', () => {
  it('asks for this locker only, with the id encoded', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { locker: { lockerNumber: 'A12', displayName: 'Locker A12', size: 'medium' } } });
    const locker = await fetchLockerDetail(api, 'tok', 'l/1');
    expect(get).toHaveBeenCalledWith('/api/v1/lockers/l%2F1', 'tok');
    expect(locker.lockerNumber).toBe('A12');
  });

  it.each([
    ['nothing', undefined],
    ['no data', { success: true }],
    ['no locker', { success: true, data: {} }],
  ])('refuses %s', async (_name, answer) => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(answer);
    await expect(fetchLockerDetail(api, 'tok', 'l-1')).rejects.toBeInstanceOf(ApiError);
  });
});
