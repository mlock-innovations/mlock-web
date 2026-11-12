import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchRazorpayPayments } from '@/lib/money-flow/history/fetch-razorpay-payments';
import { parseRazorpayPayments } from '@/lib/money-flow/history/parse-razorpay-payments';
import { fakeApi } from '../test-helpers';
import { rawPayment } from './fixtures';

describe('parseRazorpayPayments', () => {
  it('reads the payments', () => {
    expect(parseRazorpayPayments({ payments: [rawPayment()] })).toEqual([
      {
        id: 'r1',
        bookingId: 'b1',
        amountPaise: 4500,
        status: 'captured',
        paymentMethod: 'upi',
        razorpayPaymentId: 'pay_1',
        capturedAt: '2026-11-02T10:00:00.000Z',
        createdAt: '2026-11-02T10:00:00.000Z',
      },
    ]);
  });

  it('reads a payment with no method, no Razorpay id and no capture time', () => {
    const [payment] = parseRazorpayPayments({
      payments: [rawPayment({ payment_method: null, razorpay_payment_id: null, captured_at: null, status: 'failed' })],
    });
    expect(payment).toMatchObject({ paymentMethod: null, razorpayPaymentId: null, capturedAt: null, status: 'failed' });
  });

  it('reads an empty list', () => {
    expect(parseRazorpayPayments({ payments: [] })).toEqual([]);
  });

  it.each([
    ['nothing', null],
    ['no list', {}],
    ['a payment with no id', { payments: [rawPayment({ id: undefined })] }],
    ['a payment with an amount as text', { payments: [rawPayment({ amount_paise: '45' })] }],
    ['a payment with no date', { payments: [rawPayment({ created_at: undefined })] }],
    ['a payment that is not an object', { payments: ['x'] }],
  ])('refuses %s', (_label, data) => {
    expect(() => parseRazorpayPayments(data)).toThrow(ApiError);
  });
});

describe('fetchRazorpayPayments', () => {
  it('asks the server with the login token and reads the payments', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue({ success: true, data: { payments: [rawPayment()] } });
    await expect(fetchRazorpayPayments(api, 'tok')).resolves.toHaveLength(1);
    expect(get).toHaveBeenCalledWith('/api/v1/payments/history', 'tok');
  });

  it('refuses an empty answer', async () => {
    const { api, get } = fakeApi();
    get.mockResolvedValue(undefined);
    await expect(fetchRazorpayPayments(api, 'tok')).rejects.toBeInstanceOf(ApiError);
  });
});
