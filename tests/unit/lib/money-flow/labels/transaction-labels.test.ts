import { describe, expect, it } from 'vitest';
import { walletTransactionIconKey } from '@/lib/money-flow/labels/transaction-labels';

describe('walletTransactionIconKey', () => {
  it.each([
    ['credit_topup', null, 'add'],
    ['credit_refund', null, 'refund'],
    ['credit_cashback', null, 'cashback'],
    ['credit_admin', null, 'admin-credit'],
    ['debit_admin', null, 'admin-debit'],
    ['debit_booking_due', null, 'charge'],
    ['debit_booking', null, 'booking'],
    ['debit_booking', 'overtime', 'overtime'],
    ['debit_booking', 'door_open', 'door-open'],
    ['brand_new_type', null, 'other'],
  ])('%s with reference %j gets %j', (type, reference, key) => {
    expect(walletTransactionIconKey(type, reference)).toBe(key);
  });
});
