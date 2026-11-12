import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseCreatedBooking } from '@/lib/money-flow/parse-created-booking';

const valid = {
  booking: { id: 'b1', invoice_number: 'INV-1', status: 'pending' },
  razorpayOrderId: 'order_1',
  priceBreakdown: { total_paise: 2000 },
};

describe('parseCreatedBooking', () => {
  it('flattens a good answer', () => {
    expect(parseCreatedBooking(valid)).toEqual({
      booking: { id: 'b1', invoice_number: 'INV-1', status: 'pending' },
      razorpayOrderId: 'order_1',
      totalPaise: 2000,
    });
  });

  it.each([[null], [undefined], ['']])('treats a missing Razorpay order (%j) as none', (order) => {
    expect(parseCreatedBooking({ ...valid, razorpayOrderId: order }).razorpayOrderId).toBeNull();
  });

  it('accepts a free booking worth zero paise', () => {
    expect(parseCreatedBooking({ ...valid, priceBreakdown: { total_paise: 0 } }).totalPaise).toBe(0);
  });

  it.each([
    ['nothing at all', null],
    ['a list', []],
    ['an empty object', {}],
    ['a booking with no id', { ...valid, booking: { invoice_number: 'INV', status: 'x' } }],
    ['a booking with an empty id', { ...valid, booking: { id: '', invoice_number: 'INV', status: 'x' } }],
    ['no invoice number', { ...valid, booking: { id: 'b1', status: 'x' } }],
    ['no status', { ...valid, booking: { id: 'b1', invoice_number: 'INV' } }],
    ['no price', { ...valid, priceBreakdown: undefined }],
    ['a price with a fraction', { ...valid, priceBreakdown: { total_paise: 20.5 } }],
    ['a negative price', { ...valid, priceBreakdown: { total_paise: -1 } }],
    ['a price as text', { ...valid, priceBreakdown: { total_paise: '2000' } }],
    ['an order id that is a number', { ...valid, razorpayOrderId: 5 }],
  ])('refuses %s', (_label, data) => {
    expect(() => parseCreatedBooking(data)).toThrow(ApiError);
  });

  it('reports an unreadable answer as a server problem, so the booking key is kept', () => {
    try {
      parseCreatedBooking({});
      expect.unreachable('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).status).toBe(502);
      expect((error as ApiError).code).toBe('INVALID_RESPONSE');
    }
  });
});
