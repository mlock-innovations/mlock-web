import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseDueOrder } from '@/lib/money-flow/dues/parse-due-order';

const valid = { razorpay_order_id: 'order_1', amount_paise: 2000, currency: 'INR', booking_due_id: 'd1' };

describe('parseDueOrder', () => {
  it('reads a good answer for the charge that was asked for', () => {
    expect(parseDueOrder(valid, 'd1')).toEqual({ razorpayOrderId: 'order_1', amountPaise: 2000, dueId: 'd1' });
  });

  it('refuses an order made for a different charge', () => {
    expect(() => parseDueOrder({ ...valid, booking_due_id: 'other' }, 'd1')).toThrow(ApiError);
  });

  it.each([
    ['nothing', null],
    ['no order', { ...valid, razorpay_order_id: '' }],
    ['no amount', { ...valid, amount_paise: 0 }],
    ['an amount as text', { ...valid, amount_paise: '2000' }],
    ['no charge id', { ...valid, booking_due_id: undefined }],
  ])('refuses %s', (_label, data) => {
    expect(() => parseDueOrder(data, 'd1')).toThrow(ApiError);
  });
});
