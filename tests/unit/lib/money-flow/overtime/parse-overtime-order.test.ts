import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseOvertimeOrder } from '@/lib/money-flow/overtime/parse-overtime-order';

const good = { booking_id: 'b-1', overtime_amount_paise: 2500, razorpay_order_id: 'order_9' };

describe('parseOvertimeOrder', () => {
  it('reads a good order', () => {
    expect(parseOvertimeOrder(good, 'b-1')).toEqual({ razorpayOrderId: 'order_9', amountPaise: 2500 });
  });

  it.each([
    ['nothing', null],
    ['no order id', { ...good, razorpay_order_id: undefined }],
    ['an empty order id', { ...good, razorpay_order_id: '' }],
    ['a zero amount', { ...good, overtime_amount_paise: 0 }],
    ['a fractional amount', { ...good, overtime_amount_paise: 25.5 }],
    ['an amount as text', { ...good, overtime_amount_paise: '2500' }],
    ['another booking', { ...good, booking_id: 'b-2' }],
    ['no booking', { ...good, booking_id: undefined }],
  ])('refuses %s', (_label, data) => {
    expect(() => parseOvertimeOrder(data, 'b-1')).toThrow(ApiError);
  });
});
