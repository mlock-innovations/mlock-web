import '@/lib/i18n';
import { cleanup, render, screen } from '@testing-library/react';
import i18n from 'i18next';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { IoCheckmarkCircle } from 'react-icons/io5';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DetailBookingSection } from '@/components/booking-screen/DetailBookingSection';
import { DetailReceiptSection } from '@/components/booking-screen/DetailReceiptSection';
import { DetailStationSection } from '@/components/booking-screen/DetailStationSection';
import { StatusTag } from '@/components/flat/StatusTag';
import type { BookingDetail } from '@/lib/bookings/booking-detail-types';
import type { DetailLocale } from '@/lib/bookings/detail-dates';

vi.mock('@/lib/bookings/detail-dates', () => ({
  detailDateTime: (iso: string | null) => (iso === null ? null : '05 Nov 2026, 10:00 am'),
  detailDate: (iso: string | null) => (iso === null ? null : '05 Nov 2026'),
}));

// The date helpers are mocked above and ignore the locale, so any value of the right type will do.
const LOCALE = 'en-IN' as unknown as DetailLocale;

const BASE: BookingDetail = {
  id: 'abc12345-0000-0000-0000-000000000000',
  invoiceNumber: 'INV-1',
  status: 'completed',
  scheduledStart: '2026-11-05T05:00:00Z',
  scheduledEnd: '2026-11-05T06:00:00Z',
  actualStart: '2026-11-05T05:00:00Z',
  actualEnd: '2026-11-05T06:00:00Z',
  createdAt: '2026-11-05T04:00:00Z',
  durationMinutes: 60,
  amountPaise: 5000,
  discountPaise: 0,
  finalAmountPaise: 5000,
  walletAmountPaise: 0,
  paymentGateway: 'razorpay',
  stationId: 's1',
  lockerId: 'l1',
  cancellationReason: null,
  cancelledBy: null,
  phoneStored: false,
};

const HAIRLINES = '[aria-hidden="true"].h-px.bg-slate-100';
const SHARED_ROWS = '.py-\\[11px\\]';
const OLD_ROWS = '.py-1\\.5';

afterEach(() => {
  cleanup();
});

describe('DetailBookingSection', () => {
  it('lays the facts out as shared rows with a hairline between them', () => {
    const { container } = render(<DetailBookingSection booking={BASE} locale={LOCALE} />);
    expect(container.querySelectorAll(SHARED_ROWS)).toHaveLength(8);
    expect(container.querySelectorAll(HAIRLINES)).toHaveLength(7);
    expect(container.querySelectorAll(OLD_ROWS)).toHaveLength(0);
  });

  it('adds the two cancellation rows and no stray hairline', () => {
    const cancelled: BookingDetail = { ...BASE, status: 'cancelled', actualStart: null, actualEnd: null, cancellationReason: 'Changed plans', cancelledBy: null };
    const { container } = render(<DetailBookingSection booking={cancelled} locale={LOCALE} />);
    expect(container.querySelectorAll(SHARED_ROWS)).toHaveLength(7);
    expect(container.querySelectorAll(HAIRLINES)).toHaveLength(6);
    expect(container.textContent).toContain('Changed plans');
    expect(container.textContent).toContain(i18n.t('bookings.detail.cancelledBySystem'));
  });

  it('turns the real duration amber only when it is longer than the booked one', () => {
    const same = render(<DetailBookingSection booking={BASE} locale={LOCALE} />);
    expect(same.container.querySelectorAll('.text-amber-600')).toHaveLength(0);
    cleanup();
    const longer: BookingDetail = { ...BASE, actualEnd: '2026-11-05T06:30:00Z' };
    const over = render(<DetailBookingSection booking={longer} locale={LOCALE} />);
    expect(over.container.querySelectorAll('.text-amber-600')).toHaveLength(1);
  });

  it('keeps a 10px gap under the section title, as on the phone', () => {
    const { container } = render(<DetailBookingSection booking={BASE} locale={LOCALE} />);
    const title = container.querySelector('h2') as HTMLElement;
    expect(title.parentElement?.classList.contains('mb-[10px]')).toBe(true);
  });
});

describe('DetailReceiptSection', () => {
  it('lists the payment facts as shared rows with hairlines between them', () => {
    const { container } = render(<DetailReceiptSection booking={BASE} overtimePaise={0} totalPaise={5000} locale={LOCALE} />);
    expect(container.querySelectorAll(SHARED_ROWS)).toHaveLength(3);
    expect(container.querySelectorAll(HAIRLINES)).toHaveLength(2);
    expect(container.querySelectorAll(OLD_ROWS)).toHaveLength(0);
  });

  it('adds the wallet row when part of the payment came from the wallet', () => {
    const { container } = render(<DetailReceiptSection booking={{ ...BASE, walletAmountPaise: 500 }} overtimePaise={0} totalPaise={5000} locale={LOCALE} />);
    expect(container.querySelectorAll(SHARED_ROWS)).toHaveLength(4);
    expect(container.querySelectorAll(HAIRLINES)).toHaveLength(3);
  });

  it('shows the Paid tag exactly as the shared status tag draws it', () => {
    const { container } = render(<DetailReceiptSection booking={BASE} overtimePaise={0} totalPaise={5000} locale={LOCALE} />);
    const reference = render(<StatusTag label={i18n.t('bookings.paid')} icon={IoCheckmarkCircle} color="#15803d" bg="#f0fdf4" />);
    const tag = container.querySelector('span.inline-flex');
    expect(tag).not.toBeNull();
    expect(tag?.outerHTML).toBe(reference.container.firstElementChild?.outerHTML);
  });

  it('leaves 10px under the Total Paid row and then an 8px space, as on the phone', () => {
    render(<DetailReceiptSection booking={BASE} overtimePaise={0} totalPaise={5000} locale={LOCALE} />);
    const totalRow = screen.getByText(i18n.t('bookings.totalPaid')).parentElement as HTMLElement;
    expect(totalRow.classList.contains('mb-2.5')).toBe(true);
    const spacer = totalRow.nextElementSibling as HTMLElement;
    expect(spacer.classList.contains('h-2')).toBe(true);
  });

  it('keeps a 10px gap under the section title', () => {
    const { container } = render(<DetailReceiptSection booking={BASE} overtimePaise={0} totalPaise={5000} locale={LOCALE} />);
    const title = container.querySelector('h2') as HTMLElement;
    expect(title.parentElement?.classList.contains('mb-[10px]')).toBe(true);
  });
});

describe('DetailStationSection', () => {
  it('keeps a 10px gap under the section title', () => {
    const { container } = render(<DetailStationSection name="Central" addressLine1="1 Main Rd" area="Vijay Nagar" city="Indore" />);
    const title = container.querySelector('h2') as HTMLElement;
    expect(title.parentElement?.classList.contains('mb-[10px]')).toBe(true);
  });
});

describe('one shared set of rows', () => {
  const folder = join(process.cwd(), 'components/booking-screen');

  it('has no private copy of the flat section and rows', () => {
    expect(readdirSync(folder)).not.toContain('FlatSection.tsx');
  });

  it('never imports a private copy', () => {
    const offenders = readdirSync(folder).filter(
      (name) => name.endsWith('.tsx') && readFileSync(join(folder, name), 'utf8').includes("'./FlatSection'"),
    );
    expect(offenders).toEqual([]);
  });
});
