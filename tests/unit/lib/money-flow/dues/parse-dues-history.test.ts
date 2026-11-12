import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseDuesHistory } from '@/lib/money-flow/dues/parse-dues-history';
import { rawDue, rawHistory } from './fixtures';

const body = (dues: unknown[] = [rawDue()], extra: Record<string, unknown> = {}) => rawHistory(dues, extra).data;

describe('parseDuesHistory', () => {
  it('reads a pending charge', () => {
    const result = parseDuesHistory(body());
    expect(result.pendingTotalPaise).toBe(2000);
    expect(result.dues).toEqual([
      {
        id: 'd1',
        bookingId: 'b1',
        invoiceNumber: 'INV-1',
        totalDuePaise: 3000,
        amountPaidPaise: 1000,
        reason: 'Overtime charge',
        status: 'pending',
        createdAt: '2026-11-02T10:00:00Z',
        clearedAt: null,
        payments: [],
      },
    ]);
  });

  it('reads the payments made towards a charge', () => {
    const payments = [
      { id: 'p1', amount_paise: 500, payment_method: 'razorpay', razorpay_payment_id: 'pay_abc', created_at: '2026-11-02T11:00:00Z' },
      { id: 'p2', amount_paise: 500, payment_method: 'wallet', created_at: '2026-11-02T12:00:00Z' },
      { id: 'p3', amount_paise: 100, payment_method: 'cash', created_at: '2026-11-02T13:00:00Z' },
    ];
    const due = parseDuesHistory(body([rawDue({ payments, status: 'cleared', cleared_at: '2026-11-02T13:00:00Z' })])).dues[0];
    expect(due?.clearedAt).toBe('2026-11-02T13:00:00Z');
    expect(due?.payments[0]?.razorpayPaymentId).toBe('pay_abc');
    expect(due?.payments[1]?.razorpayPaymentId).toBeNull();
    expect(due?.payments.map((p) => [p.id, p.amountPaise, p.paymentMethod])).toEqual([
      ['p1', 500, 'razorpay'],
      ['p2', 500, 'wallet'],
      ['p3', 100, 'other'],
    ]);
  });

  it.each(['pending', 'cleared', 'waived'])('accepts the status %s', (status) => {
    expect(parseDuesHistory(body([rawDue({ status })])).dues[0]?.status).toBe(status);
  });

  it('reads charges the wallet paid in full at the time', () => {
    const walletCharges = [
      { id: 'w1', booking_id: 'b2', invoice_number: null, amount_paise: 400, reference_type: 'door_open', created_at: '2026-11-01T09:00:00Z' },
      { id: 'w2', booking_id: 'b3', invoice_number: 'INV-3', amount_paise: 600, reference_type: 'overtime', created_at: '2026-11-01T10:00:00Z' },
      { id: 'w3', booking_id: 'b4', invoice_number: 'INV-4', amount_paise: 100, reference_type: 'mystery', created_at: '2026-11-01T11:00:00Z' },
    ];
    const result = parseDuesHistory(body([], { wallet_charges: walletCharges, pending_total_paise: 0 }));
    expect(result.walletCharges.map((c) => [c.id, c.invoiceNumber, c.referenceType])).toEqual([
      ['w1', null, 'door_open'],
      ['w2', 'INV-3', 'overtime'],
      ['w3', 'INV-4', 'other'],
    ]);
  });

  it('treats missing wallet charges as none', () => {
    expect(parseDuesHistory({ dues: [], pending_total_paise: 0 }).walletCharges).toEqual([]);
    expect(parseDuesHistory({ dues: [], pending_total_paise: 0, wallet_charges: null }).walletCharges).toEqual([]);
  });

  it('fills in missing words with empty text, because they are only for showing', () => {
    const due = parseDuesHistory(body([rawDue({ booking_id: undefined, invoice_number: undefined, reason: undefined })])).dues[0];
    expect(due).toMatchObject({ bookingId: '', invoiceNumber: '', reason: '' });
  });

  it.each([
    ['nothing', null],
    ['no list of charges', { pending_total_paise: 0 }],
    ['a total that is text', { dues: [], pending_total_paise: '0' }],
    ['no total', { dues: [] }],
    ['wallet charges that are not a list', { dues: [], pending_total_paise: 0, wallet_charges: 'x' }],
    ['a charge with no id', { dues: [rawDue({ id: undefined })], pending_total_paise: 0 }],
    ['a charge with an unknown status', { dues: [rawDue({ status: 'weird' })], pending_total_paise: 0 }],
    ['a charge with an amount as text', { dues: [rawDue({ total_due_paise: '3000' })], pending_total_paise: 0 }],
    ['a charge with a negative amount paid', { dues: [rawDue({ amount_paid_paise: -1 })], pending_total_paise: 0 }],
    ['a charge with no date', { dues: [rawDue({ created_at: undefined })], pending_total_paise: 0 }],
    ['a charge that is not an object', { dues: ['x'], pending_total_paise: 0 }],
    ['a payment with no amount', { dues: [rawDue({ payments: [{ id: 'p', created_at: 'x' }] })], pending_total_paise: 0 }],
    ['a wallet charge with no amount', { dues: [], pending_total_paise: 0, wallet_charges: [{ id: 'w', created_at: 'x' }] }],
  ])('refuses %s, so a wrong total is never shown', (_label, data) => {
    expect(() => parseDuesHistory(data)).toThrow(ApiError);
  });
});
