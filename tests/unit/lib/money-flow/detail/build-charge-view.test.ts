import { describe, expect, it } from 'vitest';
import { localizedKey, plainText } from '@/lib/i18n/localized-text';
import { buildChargeView } from '@/lib/money-flow/detail/build-charge-view';
import type { DetailRow, DetailView } from '@/lib/money-flow/detail/view-types';
import type { ChargePayment } from '@/lib/money-flow/history/types';

function charge(overrides: Partial<ChargePayment> = {}): ChargePayment {
  return {
    id: 'pay-1',
    amountPaise: 3000,
    paymentMethod: 'razorpay',
    razorpayPaymentId: 'pay_Abc123',
    createdAt: '2026-11-08T10:15:30.000Z',
    invoiceNumber: 'INV-2026-0042',
    reason: 'overtime_shortfall',
    ...overrides,
  };
}

function rowIds(view: DetailView, sectionId: string): string[] {
  const section = view.sections.find((s) => s.id === sectionId);
  if (section === undefined) throw new Error(`no section ${sectionId}`);
  return section.rows.map((r) => r.id);
}

function row(view: DetailView, sectionId: string, rowId: string): DetailRow {
  const found = view.sections.find((s) => s.id === sectionId)?.rows.find((r) => r.id === rowId);
  if (found === undefined) throw new Error(`no row ${sectionId}/${rowId}`);
  return found;
}

function textOf(r: DetailRow) {
  if (r.value.kind !== 'text') throw new Error('not a text row');
  return r.value.text;
}

describe('buildChargeView hero', () => {
  it('is a red receipt for an outstanding charge that was paid', () => {
    expect(buildChargeView(charge()).hero).toEqual({
      iconKey: 'charge',
      tone: 'red',
      direction: 'out',
      amountPaise: 3000,
      label: localizedKey('wallet.tx.title.chargePaid'),
      iso: '2026-11-08T10:15:30.000Z',
      badge: localizedKey('dues.reason.overtime_shortfall'),
    });
  });

  it('names the reason for the badge, and never shows a code it does not know', () => {
    expect(buildChargeView(charge({ reason: 'door_open_extra' })).hero.badge).toEqual(localizedKey('dues.reason.door_open_extra'));
    expect(buildChargeView(charge({ reason: 'something_new' })).hero.badge).toEqual(localizedKey('dues.reason.other'));
  });
});

describe('buildChargeView sections', () => {
  it('has a charge section and a date section, and no status section, as on the phone', () => {
    expect(buildChargeView(charge()).sections.map((s) => s.id)).toEqual(['info', 'dateTime']);
  });

  it('shows what the charge was for, the invoice, the amount and how it was paid', () => {
    const view = buildChargeView(charge());
    expect(rowIds(view, 'info')).toEqual(['chargeFor', 'booking', 'amount', 'paidVia', 'razorpayRef']);
    expect(textOf(row(view, 'info', 'chargeFor'))).toEqual(localizedKey('dues.reason.overtime_shortfall'));
    expect(textOf(row(view, 'info', 'booking'))).toEqual(plainText('INV-2026-0042'));
    expect(textOf(row(view, 'info', 'amount'))).toEqual(plainText('₹30'));
    expect(textOf(row(view, 'info', 'paidVia'))).toEqual(plainText('Razorpay'));
    expect(textOf(row(view, 'info', 'razorpayRef'))).toEqual(plainText('pay_Abc123'));
  });

  it('says "MLock Wallet" for a payment from the wallet, or any method that is not Razorpay', () => {
    for (const paymentMethod of ['wallet', 'other'] as const) {
      const view = buildChargeView(charge({ paymentMethod, razorpayPaymentId: null }));
      expect(textOf(row(view, 'info', 'paidVia')), paymentMethod).toEqual(localizedKey('detail.paidVia.wallet'));
    }
  });

  it('leaves out the Razorpay reference when there is none', () => {
    expect(rowIds(buildChargeView(charge({ razorpayPaymentId: null })), 'info')).toEqual([
      'chargeFor',
      'booking',
      'amount',
      'paidVia',
    ]);
    expect(rowIds(buildChargeView(charge({ razorpayPaymentId: '' })), 'info')).not.toContain('razorpayRef');
  });

  it('passes the time on for the screen to write in the person\'s language', () => {
    const view = buildChargeView(charge());
    expect(rowIds(view, 'dateTime')).toEqual(['paid', 'time']);
    expect(row(view, 'dateTime', 'paid').value).toEqual({ kind: 'date', iso: '2026-11-08T10:15:30.000Z', style: 'longDate' });
    expect(row(view, 'dateTime', 'time').value).toEqual({ kind: 'date', iso: '2026-11-08T10:15:30.000Z', style: 'time' });
  });
});
