import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseHistoryPage } from '@/lib/bookings/parse-history-page';

const ASKED = { limit: 10, offset: 0 } as const;

const row = (changes: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'b-1',
  invoice_number: 'MLK-2611-00010721',
  status: 'completed',
  scheduled_start: '2026-11-03T09:55:00.000Z',
  scheduled_end: '2026-11-03T10:55:00.000Z',
  actual_start: '2026-11-03T09:56:00.000Z',
  duration_minutes: 60,
  final_amount_paise: 6000,
  payment_gateway: 'wallet',
  station_id: 's-1',
  phone_stored: true,
  ...changes,
});

const page = (bookings: unknown, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  bookings,
  limit: 10,
  offset: 0,
  ...extra,
});

function refusal(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('parseHistoryPage', () => {
  it('reads a page field by field', () => {
    const result = parseHistoryPage(page([row()]), ASKED);
    expect(result).toEqual({
      bookings: [
        {
          id: 'b-1',
          invoiceNumber: 'MLK-2611-00010721',
          status: 'completed',
          scheduledStart: '2026-11-03T09:55:00.000Z',
          durationMinutes: 60,
          amountPaise: 6000,
          paymentGateway: 'wallet',
          phoneStored: true,
        },
      ],
      limit: 10,
      offset: 0,
      fetchedCount: 1,
    });
  });

  it('accepts an empty page', () => {
    expect(parseHistoryPage(page([]), ASKED)).toEqual({ bookings: [], limit: 10, offset: 0, fetchedCount: 0 });
  });

  it('uses the limit and offset the server reports', () => {
    const result = parseHistoryPage(page([row()], { limit: 5, offset: 20 }), ASKED);
    expect(result.limit).toBe(5);
    expect(result.offset).toBe(20);
  });

  it.each([
    ['missing', undefined],
    ['text', '10'],
    ['zero', 0],
    ['a fraction', 2.5],
    ['negative', -1],
  ])('falls back to the limit that was asked for when the server limit is %s', (_name, value) => {
    expect(parseHistoryPage(page([row()], { limit: value }), { limit: 10, offset: 30 }).limit).toBe(10);
  });

  it.each([
    ['missing', undefined],
    ['text', '30'],
    ['negative', -10],
    ['a fraction', 1.5],
  ])('falls back to the offset that was asked for when the server offset is %s', (_name, value) => {
    expect(parseHistoryPage(page([row()], { offset: value }), { limit: 10, offset: 30 }).offset).toBe(30);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'x'],
    ['a list', [1]],
    ['no list of bookings', {}],
    ['bookings that are not a list', { bookings: {} }],
  ])('refuses an answer that is %s', (_name, data) => {
    const error = refusal(() => parseHistoryPage(data, ASKED));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502 });
  });

  it('leaves out a row it cannot place, keeps the rest, and still counts every row the server sent', () => {
    const result = parseHistoryPage(
      page([
        row({ id: 'ok-1' }),
        null,
        'text',
        row({ id: '' }),
        row({ id: 7 }),
        row({ id: 'no-status', status: undefined }),
        row({ id: 'empty-status', status: '' }),
        row({ id: 'no-start', scheduled_start: undefined }),
        row({ id: 'ok-2' }),
      ]),
      ASKED,
    );
    expect(result.bookings.map((b) => b.id)).toEqual(['ok-1', 'ok-2']);
    expect(result.fetchedCount).toBe(9);
  });

  it('takes missing optional text as empty and a missing phone flag as no', () => {
    const result = parseHistoryPage(page([row({ invoice_number: undefined, payment_gateway: undefined, phone_stored: undefined })]), ASKED);
    expect(result.bookings[0]).toMatchObject({ invoiceNumber: '', paymentGateway: '', phoneStored: false });
  });

  it('does not take a phone flag that is not true as stored', () => {
    expect(parseHistoryPage(page([row({ phone_stored: 'true' })]), ASKED).bookings[0]?.phoneStored).toBe(false);
  });

  it.each([
    ['text', '60'],
    ['a fraction', 59.5],
    ['negative', -1],
    ['missing', undefined],
    ['null', null],
  ])('shows no amount when the amount is %s, instead of a wrong one', (_name, value) => {
    expect(parseHistoryPage(page([row({ final_amount_paise: value })]), ASKED).bookings[0]?.amountPaise).toBeNull();
  });

  it('keeps an amount of zero', () => {
    expect(parseHistoryPage(page([row({ final_amount_paise: 0 })]), ASKED).bookings[0]?.amountPaise).toBe(0);
  });

  it.each([
    ['text', '60'],
    ['a fraction', 1.5],
    ['negative', -5],
    ['missing', undefined],
  ])('shows no length when the duration is %s', (_name, value) => {
    expect(parseHistoryPage(page([row({ duration_minutes: value })]), ASKED).bookings[0]?.durationMinutes).toBeNull();
  });
});
