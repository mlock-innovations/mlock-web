import { describe, expect, it } from 'vitest';
import { localizedKey, plainText } from '@/lib/i18n/localized-text';
import { buildRazorpayView } from '@/lib/money-flow/detail/build-razorpay-view';
import type { DetailRow, DetailView } from '@/lib/money-flow/detail/view-types';
import type { RazorpayPayment } from '@/lib/money-flow/history/types';

function payment(overrides: Partial<RazorpayPayment> = {}): RazorpayPayment {
  return {
    id: 'c4d5e6f7-1111-4222-8333-444455556666',
    bookingId: 'b0b1b2b3-aaaa-4bbb-8ccc-ddddeeeeffff',
    amountPaise: 3000,
    status: 'captured',
    paymentMethod: 'upi',
    razorpayPaymentId: 'pay_Abc123',
    capturedAt: '2026-11-08T10:16:00.000Z',
    createdAt: '2026-11-08T10:15:30.000Z',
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

describe('buildRazorpayView hero', () => {
  it('is always a red booking payment going out, whatever the method', () => {
    const { hero } = buildRazorpayView(payment());
    expect(hero).toEqual({
      iconKey: 'booking',
      tone: 'red',
      direction: 'out',
      amountPaise: 3000,
      label: localizedKey('wallet.tx.title.booking'),
      iso: '2026-11-08T10:15:30.000Z',
      badge: localizedKey('detail.category.upi'),
    });
    expect(buildRazorpayView(payment({ status: 'failed' })).hero.tone).toBe('red');
  });

  it('names the category after the method once the payment is captured', () => {
    const cases: ReadonlyArray<readonly [string | null, string]> = [
      ['upi', 'detail.category.upi'],
      ['UPI', 'detail.category.upi'],
      ['card', 'detail.category.card'],
      ['netbanking', 'detail.category.netBanking'],
      ['wallet', 'detail.category.razorpay'],
      ['emi', 'detail.category.razorpay'],
      [null, 'detail.category.razorpay'],
    ];
    for (const [method, category] of cases) {
      const { hero } = buildRazorpayView(payment({ paymentMethod: method }));
      expect(hero.badge, String(method)).toEqual(localizedKey(category));
    }
  });

  it('calls a failed payment "Failed" whatever the method', () => {
    expect(buildRazorpayView(payment({ status: 'failed', paymentMethod: 'upi' })).hero.badge).toEqual(
      localizedKey('detail.category.failed'),
    );
  });

  it('calls a payment that is neither captured nor failed "Razorpay", even with a known method', () => {
    expect(buildRazorpayView(payment({ status: 'created', paymentMethod: 'upi' })).hero.badge).toEqual(
      localizedKey('detail.category.razorpay'),
    );
    expect(buildRazorpayView(payment({ status: 'authorized', paymentMethod: 'card' })).hero.badge).toEqual(
      localizedKey('detail.category.razorpay'),
    );
  });
});

describe('buildRazorpayView sections', () => {
  it('lists the sections in the same order as the phone app', () => {
    expect(buildRazorpayView(payment()).sections.map((s) => s.id)).toEqual(['info', 'dateTime', 'status']);
  });

  it('shows short upper-case ids, the amount, the method and the Razorpay reference', () => {
    const view = buildRazorpayView(payment());
    expect(rowIds(view, 'info')).toEqual(['paymentId', 'bookingId', 'amount', 'method', 'razorpayRef']);
    expect(textOf(row(view, 'info', 'paymentId'))).toEqual(plainText('C4D5E6F7'));
    expect(textOf(row(view, 'info', 'bookingId'))).toEqual(plainText('B0B1B2B3'));
    expect(textOf(row(view, 'info', 'amount'))).toEqual(plainText('₹30'));
    expect(textOf(row(view, 'info', 'method'))).toEqual(localizedKey('wallet.tx.method.upi'));
    expect(textOf(row(view, 'info', 'razorpayRef'))).toEqual(plainText('pay_Abc123'));
  });

  it('says the method is unknown when the server did not send one', () => {
    const view = buildRazorpayView(payment({ paymentMethod: null }));
    expect(textOf(row(view, 'info', 'method'))).toEqual(localizedKey('detail.unknown'));
  });

  it('leaves out the Razorpay reference when there is none', () => {
    expect(rowIds(buildRazorpayView(payment({ razorpayPaymentId: null })), 'info')).not.toContain('razorpayRef');
    expect(rowIds(buildRazorpayView(payment({ razorpayPaymentId: '' })), 'info')).not.toContain('razorpayRef');
  });

  it('passes the times on for the screen to write in the person\'s language', () => {
    const view = buildRazorpayView(payment());
    expect(rowIds(view, 'dateTime')).toEqual(['created', 'time', 'capturedAt']);
    expect(row(view, 'dateTime', 'created').value).toEqual({ kind: 'date', iso: '2026-11-08T10:15:30.000Z', style: 'longDate' });
    expect(row(view, 'dateTime', 'time').value).toEqual({ kind: 'date', iso: '2026-11-08T10:15:30.000Z', style: 'time' });
    expect(row(view, 'dateTime', 'capturedAt').value).toEqual({ kind: 'date', iso: '2026-11-08T10:16:00.000Z', style: 'dateTime' });
  });

  it('leaves out the captured time when the payment was never captured', () => {
    expect(rowIds(buildRazorpayView(payment({ capturedAt: null, status: 'failed' })), 'dateTime')).toEqual(['created', 'time']);
  });
});

describe('buildRazorpayView status', () => {
  it('marks a captured payment as received', () => {
    const view = buildRazorpayView(payment());
    expect(rowIds(view, 'status')).toEqual(['status', 'gateway']);
    const status = row(view, 'status', 'status');
    expect(textOf(status)).toEqual(localizedKey('detail.status.captured'));
    expect(status.note).toEqual(localizedKey('detail.note.paymentReceived'));
    expect(status.state).toBe('ok');
    expect(textOf(row(view, 'status', 'gateway'))).toEqual(plainText('Razorpay'));
  });

  it('marks every other status as not completed, in words the person can read', () => {
    const cases: ReadonlyArray<readonly [string, ReturnType<typeof plainText>]> = [
      ['failed', localizedKey('wallet.tx.status.failed')],
      ['created', localizedKey('wallet.tx.status.pending')],
      ['authorized', localizedKey('wallet.tx.status.authorized')],
      ['refunded', localizedKey('wallet.tx.status.refunded')],
      ['weird_state', plainText('Weird State')],
    ];
    for (const [status, words] of cases) {
      const row_ = row(buildRazorpayView(payment({ status })), 'status', 'status');
      expect(textOf(row_), status).toEqual(words);
      expect(row_.note, status).toEqual(localizedKey('detail.note.paymentNotCompleted'));
      expect(row_.state, status).toBe('failed');
    }
  });
});
