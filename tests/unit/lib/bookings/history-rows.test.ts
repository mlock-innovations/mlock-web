import { describe, expect, it } from 'vitest';
import { buildHistoryRows, historyRowFacts, nextHistoryOffset } from '@/lib/bookings/history-rows';
import type { HistoryBooking, HistoryPage } from '@/lib/bookings/history-types';

const NOW = new Date('2026-11-03T10:00:00.000Z');
const TODAY = '2026-11-03T09:55:00.000Z';
const YESTERDAY = '2026-11-02T09:55:00.000Z';
const LAST_MONTH = '2026-10-20T09:55:00.000Z';

const booking = (changes: Partial<HistoryBooking> = {}): HistoryBooking => ({
  id: 'b-1',
  invoiceNumber: 'MLK-1',
  status: 'completed',
  scheduledStart: TODAY,
  durationMinutes: 60,
  amountPaise: 6000,
  paymentGateway: 'wallet',
  phoneStored: false,
  ...changes,
});

const pageOf = (bookings: HistoryBooking[], changes: Partial<HistoryPage> = {}): HistoryPage => ({
  bookings,
  limit: 10,
  offset: 0,
  fetchedCount: bookings.length,
  ...changes,
});

describe('nextHistoryOffset', () => {
  it('asks for the next page when this one was full', () => {
    expect(nextHistoryOffset(pageOf([], { limit: 10, offset: 20, fetchedCount: 10 }))).toBe(30);
  });

  it('stops when the page was short or empty', () => {
    expect(nextHistoryOffset(pageOf([], { fetchedCount: 9 }))).toBeUndefined();
    expect(nextHistoryOffset(pageOf([], { fetchedCount: 0 }))).toBeUndefined();
  });

  it('counts the rows the server sent, not the rows that could be read', () => {
    expect(nextHistoryOffset(pageOf([booking()], { fetchedCount: 10 }))).toBe(10);
  });
});

describe('buildHistoryRows', () => {
  it('gives nothing for no pages or empty pages', () => {
    expect(buildHistoryRows([], { hideInProgress: false }, NOW)).toEqual([]);
    expect(buildHistoryRows([pageOf([])], { hideInProgress: false }, NOW)).toEqual([]);
  });

  it('puts one heading above each run of bookings from the same day', () => {
    const rows = buildHistoryRows(
      [
        pageOf([
          booking({ id: 'a', scheduledStart: TODAY }),
          booking({ id: 'b', scheduledStart: TODAY }),
          booking({ id: 'c', scheduledStart: YESTERDAY }),
          booking({ id: 'd', scheduledStart: LAST_MONTH }),
        ]),
      ],
      { hideInProgress: false },
      NOW,
    );
    expect(rows.map((r) => (r.kind === 'header' ? `# ${r.label}` : r.booking.id))).toEqual([
      '# Today',
      'a',
      'b',
      '# Yesterday',
      'c',
      '# Last month',
      'd',
    ]);
  });

  it('keeps a heading from repeating across the join of two pages', () => {
    const rows = buildHistoryRows(
      [pageOf([booking({ id: 'a' })]), pageOf([booking({ id: 'b' })], { offset: 10 })],
      { hideInProgress: false },
      NOW,
    );
    expect(rows.filter((r) => r.kind === 'header')).toHaveLength(1);
  });

  it('gives every row its own key, headings included', () => {
    const rows = buildHistoryRows(
      [pageOf([booking({ id: 'a' }), booking({ id: 'b', scheduledStart: YESTERDAY })])],
      { hideInProgress: false },
      NOW,
    );
    const keys = rows.map((r) => r.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(rows.find((r) => r.kind === 'booking' && r.booking.id === 'a')?.key).toBe('a');
  });

  it('shows a booking only once when a new booking pushed it onto two pages', () => {
    const rows = buildHistoryRows(
      [pageOf([booking({ id: 'a' }), booking({ id: 'b' })]), pageOf([booking({ id: 'b' }), booking({ id: 'c' })], { offset: 10 })],
      { hideInProgress: false },
      NOW,
    );
    expect(rows.flatMap((r) => (r.kind === 'booking' ? [r.booking.id] : []))).toEqual(['a', 'b', 'c']);
  });

  it('leaves out bookings that are still going on when asked to (the Profile list)', () => {
    const rows = buildHistoryRows(
      [pageOf([booking({ id: 'a', status: 'active' }), booking({ id: 'b', status: 'pending' }), booking({ id: 'c', status: 'confirmed' }), booking({ id: 'd' })])],
      { hideInProgress: true },
      NOW,
    );
    expect(rows.flatMap((r) => (r.kind === 'booking' ? [r.booking.id] : []))).toEqual(['c', 'd']);
  });

  it('keeps them otherwise (the Bookings tab, which shows the list only when nothing is active)', () => {
    const rows = buildHistoryRows([pageOf([booking({ id: 'a', status: 'pending' })])], { hideInProgress: false }, NOW);
    expect(rows.flatMap((r) => (r.kind === 'booking' ? [r.booking.id] : []))).toEqual(['a']);
  });

  it('puts no heading above bookings that were all left out', () => {
    expect(buildHistoryRows([pageOf([booking({ status: 'active' })])], { hideInProgress: true }, NOW)).toEqual([]);
  });
});

describe('historyRowFacts', () => {
  it.each([
    ['completed', true],
    ['active', true],
    ['confirmed', true],
    ['cancelled', false],
    ['expired', false],
    ['pending', false],
  ])('%s: paid is %s', (status, paid) => {
    const facts = historyRowFacts(booking({ status, phoneStored: true }));
    expect(facts.wasPaid).toBe(paid);
    expect(facts.showAmount).toBe(paid);
    expect(facts.showPhoneStored).toBe(paid);
    expect(facts.method === null).toBe(!paid);
  });

  it('names the wallet, and calls every other way of paying a card payment', () => {
    expect(historyRowFacts(booking({ paymentGateway: 'wallet' })).method).toBe('wallet');
    expect(historyRowFacts(booking({ paymentGateway: 'razorpay' })).method).toBe('razorpay');
    expect(historyRowFacts(booking({ paymentGateway: '' })).method).toBe('razorpay');
  });

  it('shows no amount when the amount could not be read, but still shows the way of paying', () => {
    const facts = historyRowFacts(booking({ amountPaise: null }));
    expect(facts.showAmount).toBe(false);
    expect(facts.method).toBe('wallet');
  });

  it('shows an amount of zero', () => {
    expect(historyRowFacts(booking({ amountPaise: 0 })).showAmount).toBe(true);
  });

  it('shows "phone stored" only when it was stored', () => {
    expect(historyRowFacts(booking({ phoneStored: false })).showPhoneStored).toBe(false);
    expect(historyRowFacts(booking({ phoneStored: true })).showPhoneStored).toBe(true);
  });

  it.each([
    ['completed', 'check', 'good', 'bookings.status.completed'],
    ['active', 'clock', 'good', 'bookings.status.active'],
    ['cancelled', 'close', 'bad', 'bookings.status.cancelled'],
    ['confirmed', 'clock', 'info', 'bookings.status.confirmed'],
    ['expired', 'clock', 'warn', 'bookings.status.expired'],
    ['pending', 'clock', 'pending', 'bookings.status.pending'],
    ['something-new', 'clock', 'neutral', null],
  ])('%s: icon %s, tone %s, label %s', (status, icon, tone, labelKey) => {
    const facts = historyRowFacts(booking({ status }));
    expect(facts.icon).toBe(icon);
    expect(facts.tone).toBe(tone);
    expect(facts.statusLabelKey).toBe(labelKey);
  });
});
