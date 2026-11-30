import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { NotificationRow } from '@/components/notifications-screen/NotificationRow';
import { detailDate } from '@/lib/bookings/detail-dates';
import type { AppNotification } from '@/lib/notifications/types';

afterEach(cleanup);

const NOW = new Date('2026-11-02T12:00:00Z');

function entry(over: Partial<AppNotification> = {}): AppNotification {
  return {
    id: 'n1',
    title: 'Booking confirmed',
    body: 'Locker 4 is ready for you.',
    referenceType: 'booking',
    readAt: null,
    createdAt: '2026-11-02T10:00:00Z',
    ...over,
  };
}

function renderRow(over: Partial<AppNotification> = {}) {
  const item = entry(over);
  const onOpen = vi.fn();
  const view = render(<NotificationRow item={item} now={NOW} locale="en-IN" onOpen={onOpen} />);
  return { ...view, item, onOpen };
}

describe('NotificationRow', () => {
  it('shows the title, the message and how long ago it arrived', () => {
    renderRow();
    expect(screen.getByText('Booking confirmed')).toBeTruthy();
    expect(screen.getByText('Locker 4 is ready for you.')).toBeTruthy();
    expect(screen.getByText('2h ago')).toBeTruthy();
  });

  it('shows the unread dot only while the notification is unread', () => {
    renderRow();
    expect(screen.getByLabelText('Unread')).toBeTruthy();
    cleanup();
    renderRow({ readAt: '2026-11-02T11:00:00Z' });
    expect(screen.queryByLabelText('Unread')).toBeNull();
  });

  it('reports a tap with the notification that was tapped', () => {
    const { onOpen, item } = renderRow();
    fireEvent.click(screen.getByRole('button', { name: /Booking confirmed/ }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith(item);
  });

  it.each([
    ['booking', 'booking'],
    ['booking_due', 'charge'],
    ['wallet_topup', 'wallet'],
    ['refund', 'refund'],
    [null, 'bell'],
    ['something_new', 'bell'],
  ])('shows the %s icon as "%s"', (referenceType, icon) => {
    const { container } = renderRow({ referenceType });
    expect(container.querySelector('[data-icon]')?.getAttribute('data-icon')).toBe(icon);
  });

  it('writes a date once the notification is a week old or more', () => {
    const iso = '2026-10-20T10:00:00Z';
    renderRow({ createdAt: iso });
    expect(screen.getByText(detailDate(iso, 'en-IN') ?? 'missing')).toBeTruthy();
  });

  it('shows no time at all when the time cannot be read', () => {
    renderRow({ createdAt: 'not-a-date' });
    expect(screen.queryByText(/ago|Just now/)).toBeNull();
  });
});
