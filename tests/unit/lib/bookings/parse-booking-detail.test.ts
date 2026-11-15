import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseBookingDetail } from '@/lib/bookings/parse-booking-detail';

const raw = (changes: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'b-1',
  invoice_number: 'MLK-2611-00010721',
  status: 'completed',
  scheduled_start: '2026-11-03T09:55:00.000Z',
  scheduled_end: '2026-11-03T10:55:00.000Z',
  actual_start: '2026-11-03T09:56:00.000Z',
  actual_end: '2026-11-03T10:50:00.000Z',
  duration_minutes: 60,
  amount_paise: 6000,
  discount_paise: 500,
  final_amount_paise: 5500,
  wallet_amount_paise: 5500,
  payment_gateway: 'wallet',
  station_id: 's-1',
  locker_id: 'l-1',
  cancellation_reason: null,
  cancelled_by: null,
  created_at: '2026-11-03T09:54:00.000Z',
  phone_stored: true,
  ...changes,
});

const answer = (booking: unknown = raw(), events: unknown = []): unknown => ({ booking, events });

function refusal(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('parseBookingDetail', () => {
  it('reads the booking the way the server sent it', () => {
    expect(parseBookingDetail(answer()).booking).toEqual({
      id: 'b-1',
      invoiceNumber: 'MLK-2611-00010721',
      status: 'completed',
      scheduledStart: '2026-11-03T09:55:00.000Z',
      scheduledEnd: '2026-11-03T10:55:00.000Z',
      actualStart: '2026-11-03T09:56:00.000Z',
      actualEnd: '2026-11-03T10:50:00.000Z',
      durationMinutes: 60,
      amountPaise: 6000,
      discountPaise: 500,
      finalAmountPaise: 5500,
      walletAmountPaise: 5500,
      paymentGateway: 'wallet',
      stationId: 's-1',
      lockerId: 'l-1',
      cancellationReason: null,
      cancelledBy: null,
      createdAt: '2026-11-03T09:54:00.000Z',
      phoneStored: true,
    });
  });

  it('reads the events next to it, in the server order', () => {
    const event = { id: 'e-1', event_type: 'payment_succeeded', from_status: 'confirmed', to_status: 'active', triggered_by: 'system', metadata: null, created_at: '2026-11-03T09:55:00.000Z' };
    expect(parseBookingDetail(answer(raw(), [event])).events.map((e) => e.eventType)).toEqual(['payment_succeeded']);
  });

  it('takes a missing discount or wallet amount as zero, since the server leaves them out when unused', () => {
    const { booking } = parseBookingDetail(answer(raw({ discount_paise: undefined, wallet_amount_paise: null })));
    expect(booking).toMatchObject({ discountPaise: 0, walletAmountPaise: 0 });
  });

  it('shows details that are missing or unreadable as empty, since they are only shown', () => {
    const { booking } = parseBookingDetail(
      answer(raw({ invoice_number: 4, scheduled_start: 'soon', actual_start: null, actual_end: 5, created_at: undefined, duration_minutes: 'long', cancellation_reason: 7, phone_stored: 'yes', payment_gateway: null, station_id: undefined })),
    );
    expect(booking).toMatchObject({
      invoiceNumber: '',
      scheduledStart: null,
      actualStart: null,
      actualEnd: null,
      createdAt: null,
      durationMinutes: null,
      cancellationReason: null,
      phoneStored: false,
      paymentGateway: '',
      stationId: '',
    });
  });

  it('reads the cancellation reason and who cancelled', () => {
    const { booking } = parseBookingDetail(answer(raw({ status: 'cancelled', cancellation_reason: 'Changed my mind', cancelled_by: 'user' })));
    expect(booking).toMatchObject({ cancellationReason: 'Changed my mind', cancelledBy: 'user' });
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'x'],
    ['no booking', { events: [] }],
    ['a booking that is text', { booking: 'b-1', events: [] }],
    ['a booking without an id', answer(raw({ id: '' }))],
    ['no events list', { booking: raw() }],
    ['an amount that is a fraction', answer(raw({ amount_paise: 60.5 }))],
    ['a final amount that is text', answer(raw({ final_amount_paise: '5500' }))],
    ['a final amount that is negative', answer(raw({ final_amount_paise: -1 }))],
    ['a missing final amount', answer(raw({ final_amount_paise: undefined }))],
    ['a discount that is not money', answer(raw({ discount_paise: 'a lot' }))],
    ['a wallet amount that is a fraction', answer(raw({ wallet_amount_paise: 1.5 }))],
  ])('refuses an answer with %s, because it cannot be shown honestly', (_name, data) => {
    const error = refusal(() => parseBookingDetail(data));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502 });
  });
});
