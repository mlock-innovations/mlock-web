import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { NotificationsFilters } from '@/components/notifications-screen/NotificationsFilters';
import { NO_FILTER, type NotificationFilter } from '@/lib/notifications/filters';

afterEach(cleanup);

function renderFilters(filter: NotificationFilter = NO_FILTER) {
  const onUnreadOnlyChange = vi.fn();
  const onTypeChange = vi.fn();
  render(<NotificationsFilters filter={filter} onUnreadOnlyChange={onUnreadOnlyChange} onTypeChange={onTypeChange} />);
  return { onUnreadOnlyChange, onTypeChange };
}

describe('NotificationsFilters: the chips', () => {
  it('shows All and Unread, with the current one marked as pressed', () => {
    renderFilters();
    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Unread' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('marks Unread as pressed when only unread notifications are shown', () => {
    renderFilters({ unreadOnly: true, type: 'all' });
    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Unread' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('reports the choice of Unread and of All', () => {
    const { onUnreadOnlyChange } = renderFilters();
    fireEvent.click(screen.getByRole('button', { name: 'Unread' }));
    expect(onUnreadOnlyChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(onUnreadOnlyChange).toHaveBeenLastCalledWith(false);
  });
});

describe('NotificationsFilters: the type sheet', () => {
  it('names the current type on its button: "All types" at first, then the chosen type', () => {
    renderFilters();
    expect(screen.getByRole('button', { name: 'All types' })).toBeTruthy();
    cleanup();
    renderFilters({ unreadOnly: false, type: 'wallet' });
    expect(screen.getByRole('button', { name: 'Wallet & refunds' })).toBeTruthy();
  });

  it('is closed at first and opens from the type button with its four choices', () => {
    renderFilters();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'All types' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Filter by type')).toBeTruthy();
    expect(screen.getAllByRole('radio').map((option) => option.textContent)).toEqual([
      'All types',
      'Bookings',
      'Wallet & refunds',
      'Outstanding charges',
    ]);
  });

  it('marks the current type as the checked one', () => {
    renderFilters({ unreadOnly: false, type: 'booking' });
    fireEvent.click(screen.getByRole('button', { name: 'Bookings' }));
    expect(screen.getByRole('radio', { name: 'Bookings' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'All types' }).getAttribute('aria-checked')).toBe('false');
  });

  it('reports the chosen type and closes', async () => {
    const { onTypeChange } = renderFilters();
    fireEvent.click(screen.getByRole('button', { name: 'All types' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Outstanding charges' }));
    expect(onTypeChange).toHaveBeenCalledTimes(1);
    expect(onTypeChange).toHaveBeenCalledWith('charges');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
