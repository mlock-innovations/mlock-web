import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseTopupOrder } from '@/lib/money-flow/wallet/parse-topup-order';

const valid = { razorpay_order_id: 'order_1', amount_paise: 10000, currency: 'INR', wallet_id: 'w1' };

describe('parseTopupOrder', () => {
  it('reads a good answer', () => {
    expect(parseTopupOrder(valid)).toEqual({ razorpayOrderId: 'order_1', amountPaise: 10000 });
  });

  it.each([
    ['nothing', null],
    ['no order', { ...valid, razorpay_order_id: undefined }],
    ['an empty order', { ...valid, razorpay_order_id: '' }],
    ['an order that is a number', { ...valid, razorpay_order_id: 5 }],
    ['no amount', { ...valid, amount_paise: undefined }],
    ['an amount of zero', { ...valid, amount_paise: 0 }],
    ['an amount with a fraction', { ...valid, amount_paise: 100.5 }],
    ['an amount as text', { ...valid, amount_paise: '10000' }],
  ])('refuses %s', (_label, data) => {
    expect(() => parseTopupOrder(data)).toThrow(ApiError);
  });
});
