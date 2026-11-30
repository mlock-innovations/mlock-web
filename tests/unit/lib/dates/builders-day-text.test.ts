import { describe, expect, it } from 'vitest';
import type { DayText } from '@/lib/dates/day-label';
import { buildHistoryRows } from '@/lib/bookings/history-rows';
import type { HistoryBooking, HistoryPage } from '@/lib/bookings/history-types';
import { buildDuesHistoryRows } from '@/lib/money-flow/dues/history-rows';
import type { Due } from '@/lib/money-flow/dues/types';
import { groupByDay } from '@/lib/money-flow/history/group-by-day';
import { buildNotificationRows } from '@/lib/notifications/rows';
import type { AppNotification } from '@/lib/notifications/types';
import { walletItem } from '../money-flow/history/fixtures';

const HINDI: DayText = {
  today: 'आज',
  yesterday: 'कल',
  lastWeek: 'पिछला सप्ताह',
  earlierThisMonth: 'इस महीने पहले',
  lastMonth: 'पिछला महीना',
  earlier: 'पहले',
  locale: 'hi-IN',
};

// Local-time dates, so the tests behave the same in every time zone.
const NOW = new Date(2026, 10, 5, 15, 0);
const at = (day: number, hour: number): string => new Date(2026, 10, day, hour, 0).toISOString();

/** The day headings of a list of rows, in order. */
function headings(rows: readonly object[]): string[] {
  return rows.flatMap((row) =>
    'kind' in row && row.kind === 'header' && 'label' in row && typeof row.label === 'string' ? [row.label] : [],
  );
}

function booking(id: string, scheduledStart: string): HistoryBooking {
  return {
    id,
    invoiceNumber: `MLK-${id}`,
    status: 'completed',
    scheduledStart,
    durationMinutes: 60,
    amountPaise: 6000,
    paymentGateway: 'wallet',
    phoneStored: false,
  };
}

function pageOf(bookings: HistoryBooking[]): HistoryPage {
  return { bookings, limit: 10, offset: 0, fetchedCount: bookings.length };
}

function notification(id: string, createdAt: string): AppNotification {
  return { id, title: `t-${id}`, body: '', referenceType: null, readAt: null, createdAt };
}

function due(id: string, createdAt: string): Due {
  return {
    id,
    bookingId: 'b1',
    invoiceNumber: `INV-${id}`,
    totalDuePaise: 3000,
    amountPaidPaise: 3000,
    reason: 'overtime_shortfall',
    status: 'cleared',
    createdAt,
    clearedAt: createdAt,
    payments: [],
  };
}

describe('the wallet history', () => {
  const items = [walletItem({ id: 'a', createdAt: at(5, 12) }), walletItem({ id: 'b', createdAt: at(4, 18) })];

  it('writes its day headings with the words it is given', () => {
    expect(headings(groupByDay(items, NOW, HINDI))).toEqual(['आज', 'कल']);
  });

  it('keeps writing them in English when no words are given', () => {
    expect(headings(groupByDay(items, NOW))).toEqual(['Today', 'Yesterday']);
  });
});

describe('the bookings history', () => {
  const pages = [pageOf([booking('a', at(5, 12)), booking('b', at(4, 12))])];

  it('writes its day headings with the words it is given', () => {
    expect(headings(buildHistoryRows(pages, { hideInProgress: false, dayText: HINDI }, NOW))).toEqual(['आज', 'कल']);
  });

  it('keeps writing them in English when no words are given', () => {
    expect(headings(buildHistoryRows(pages, { hideInProgress: false }, NOW))).toEqual(['Today', 'Yesterday']);
  });
});

describe('the alerts list', () => {
  const items = [notification('a', at(5, 12)), notification('b', at(4, 12))];

  it('writes its day headings with the words it is given', () => {
    expect(headings(buildNotificationRows(items, NOW, HINDI))).toEqual(['आज', 'कल']);
  });

  it('keeps writing them in English when no words are given', () => {
    expect(headings(buildNotificationRows(items, NOW))).toEqual(['Today', 'Yesterday']);
  });
});

describe('the outstanding charges history', () => {
  const dues = [due('a', at(5, 12)), due('b', at(4, 12))];

  it('writes its day headings with the words it is given', () => {
    expect(headings(buildDuesHistoryRows({ dues, walletCharges: [], now: NOW, dayText: HINDI }))).toEqual(['आज', 'कल']);
  });

  it('keeps writing them in English when no words are given', () => {
    expect(headings(buildDuesHistoryRows({ dues, walletCharges: [], now: NOW }))).toEqual(['Today', 'Yesterday']);
  });
});
