import { describe, expect, it } from 'vitest';
import { localizedKey, plainText } from '@/lib/i18n/localized-text';
import { buildWalletView } from '@/lib/money-flow/detail/build-wallet-view';
import type { DetailRow, DetailView } from '@/lib/money-flow/detail/view-types';
import type { WalletTransactionDetail } from '@/lib/money-flow/detail/types';

function tx(overrides: Partial<WalletTransactionDetail> = {}): WalletTransactionDetail {
  return {
    id: '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b',
    type: 'credit_topup',
    amountPaise: 5000,
    balanceAfterPaise: 12000,
    description: 'Wallet top-up',
    referenceType: null,
    createdAt: '2026-11-08T10:15:30.000Z',
    walletId: 'a1b2c3d4-0000-4000-8000-000000000000',
    referenceId: null,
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

describe('buildWalletView hero', () => {
  it('describes a top-up as money coming in', () => {
    const { hero } = buildWalletView(tx());
    expect(hero).toEqual({
      iconKey: 'add',
      tone: 'green',
      direction: 'in',
      amountPaise: 5000,
      label: localizedKey('wallet.tx.title.moneyAdded'),
      iso: '2026-11-08T10:15:30.000Z',
      badge: localizedKey('detail.category.topup'),
    });
  });

  it('describes a booking payment as money going out', () => {
    const { hero } = buildWalletView(tx({ type: 'debit_booking' }));
    expect(hero.direction).toBe('out');
    expect(hero.tone).toBe('red');
    expect(hero.iconKey).toBe('booking');
    expect(hero.label).toEqual(localizedKey('wallet.tx.title.booking'));
    expect(hero.badge).toEqual(localizedKey('detail.category.booking'));
  });

  it('uses the overtime picture and title for an overtime debit', () => {
    const { hero } = buildWalletView(tx({ type: 'debit_booking', referenceType: 'overtime' }));
    expect(hero.iconKey).toBe('overtime');
    expect(hero.label).toEqual(localizedKey('wallet.tx.title.overtime'));
  });

  it('gives each kind of credit and debit its own colour and category', () => {
    const cases: ReadonlyArray<readonly [string, string, string]> = [
      ['credit_refund', 'blue', 'detail.category.refund'],
      ['credit_cashback', 'purple', 'detail.category.cashback'],
      ['credit_admin', 'cyan', 'detail.category.admin'],
      ['debit_admin', 'red', 'detail.category.admin'],
      ['debit_booking_due', 'red', 'detail.category.outstandingCharge'],
    ];
    for (const [type, tone, category] of cases) {
      const { hero } = buildWalletView(tx({ type }));
      expect(hero.tone, type).toBe(tone);
      expect(hero.badge, type).toEqual(localizedKey(category));
    }
  });

  it('treats a kind it does not know as neutral and never shows the raw code as a title', () => {
    const { hero } = buildWalletView(tx({ type: 'something_new' }));
    expect(hero.tone).toBe('slate');
    expect(hero.iconKey).toBe('other');
    expect(hero.direction).toBe('out');
    expect(hero.label).toEqual(localizedKey('wallet.tx.title.other'));
    expect(hero.badge).toEqual(localizedKey('detail.category.other'));
  });
});

describe('buildWalletView sections', () => {
  it('lists the sections in the same order as the phone app', () => {
    const view = buildWalletView(tx());
    expect(view.sections.map((s) => s.id)).toEqual(['info', 'dateTime', 'balance', 'status']);
    expect(view.sections[2]?.title).toEqual(localizedKey('wallet.availableBalance'));
  });

  it('shows short upper-case ids and a readable type', () => {
    const view = buildWalletView(tx());
    expect(textOf(row(view, 'info', 'transactionId'))).toEqual(plainText('3F2B8C1E'));
    expect(textOf(row(view, 'info', 'type'))).toEqual(plainText('Credit Topup'));
    expect(textOf(row(view, 'info', 'category'))).toEqual(localizedKey('detail.category.topup'));
    expect(textOf(row(view, 'info', 'description'))).toEqual(plainText('Wallet top-up'));
  });

  it('says there is no description when there is none or it is empty', () => {
    expect(textOf(row(buildWalletView(tx({ description: null })), 'info', 'description'))).toEqual(
      localizedKey('detail.noDescription'),
    );
    expect(textOf(row(buildWalletView(tx({ description: '' })), 'info', 'description'))).toEqual(
      localizedKey('detail.noDescription'),
    );
  });

  it('leaves out the reference rows when there is no reference', () => {
    expect(rowIds(buildWalletView(tx()), 'info')).toEqual(['transactionId', 'type', 'category', 'description']);
  });

  it('adds the reference id (12 characters) and reference type when present', () => {
    const view = buildWalletView(tx({ referenceId: 'abcdef12-3456-7890-abcd-ef1234567890', referenceType: 'door_open' }));
    expect(rowIds(view, 'info')).toEqual([
      'transactionId',
      'type',
      'category',
      'description',
      'referenceId',
      'referenceType',
    ]);
    expect(textOf(row(view, 'info', 'referenceId'))).toEqual(plainText('ABCDEF12-345'));
    expect(textOf(row(view, 'info', 'referenceType'))).toEqual(plainText('Door Open'));
  });

  it('passes the time on in three ways for the screen to write in the person\'s language', () => {
    const view = buildWalletView(tx());
    expect(row(view, 'dateTime', 'date').value).toEqual({ kind: 'date', iso: '2026-11-08T10:15:30.000Z', style: 'longDate' });
    expect(row(view, 'dateTime', 'time').value).toEqual({ kind: 'date', iso: '2026-11-08T10:15:30.000Z', style: 'time' });
    expect(row(view, 'dateTime', 'fullTimestamp').value).toEqual({ kind: 'date', iso: '2026-11-08T10:15:30.000Z', style: 'dateTime' });
  });

  it('works out the balance before a credit by taking the amount off', () => {
    const view = buildWalletView(tx({ type: 'credit_topup', amountPaise: 5000, balanceAfterPaise: 12000 }));
    expect(textOf(row(view, 'balance', 'balanceBefore'))).toEqual(plainText('₹70'));
    expect(row(view, 'balance', 'amount').label).toEqual(localizedKey('wallet.addMoney'));
    expect(textOf(row(view, 'balance', 'amount'))).toEqual(plainText('+₹50'));
    expect(textOf(row(view, 'balance', 'balanceAfter'))).toEqual(plainText('₹120'));
  });

  it('works out the balance before a debit by adding the amount back', () => {
    const view = buildWalletView(tx({ type: 'debit_booking', amountPaise: 2050, balanceAfterPaise: 10000 }));
    expect(textOf(row(view, 'balance', 'balanceBefore'))).toEqual(plainText('₹120.50'));
    expect(row(view, 'balance', 'amount').label).toEqual(localizedKey('bookings.amount'));
    expect(textOf(row(view, 'balance', 'amount'))).toEqual(plainText('-₹20.50'));
    expect(textOf(row(view, 'balance', 'balanceAfter'))).toEqual(plainText('₹100'));
  });

  it('shows the status, who processed it and a short wallet id', () => {
    const view = buildWalletView(tx());
    expect(rowIds(view, 'status')).toEqual(['status', 'processedBy', 'walletId']);
    const status = row(view, 'status', 'status');
    expect(textOf(status)).toEqual(localizedKey('bookings.status.completed'));
    expect(status.note).toEqual(localizedKey('detail.note.walletProcessed'));
    expect(status.state).toBe('ok');
    expect(textOf(row(view, 'status', 'processedBy'))).toEqual(plainText('MLock Payment System'));
    expect(textOf(row(view, 'status', 'walletId'))).toEqual(plainText('A1B2C3D4'));
  });
});
