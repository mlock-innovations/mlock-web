import { cleanup, render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { AppShell } from '@/components/layout/AppShell';
import { useActiveBooking } from '@/lib/use-active-booking';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
vi.mock('@/lib/use-active-booking', () => ({ useActiveBooking: vi.fn() }));
vi.mock('@/lib/notifications/use-unread-count', () => ({ useUnreadCount: () => ({ data: undefined }) }));

const RUNNING = {
  booking: { id: 'b1', reference: 'INV-9', expiresAtMs: 0, serverOffsetMs: 0 },
  remainingSeconds: 3600,
  isLoading: false,
};
const NONE = { booking: null, remainingSeconds: null, isLoading: false };

beforeEach(() => {
  vi.mocked(usePathname).mockReturnValue('/dashboard');
  vi.mocked(useActiveBooking).mockReturnValue(RUNNING);
});

afterEach(cleanup);

describe('AppShell', () => {
  it('shows the page, the banner and the tab bar', () => {
    render(
      <AppShell>
        <p>page body</p>
      </AppShell>,
    );
    expect(screen.getByText('page body')).toBeTruthy();
    expect(screen.getByText('INV-9')).toBeTruthy();
    expect(screen.getByTestId('bottom-tab-bar')).toBeTruthy();
  });

  it('has no header bar on the phone, like the mobile app', () => {
    const { container } = render(<AppShell>x</AppShell>);
    expect(container.querySelector('header')).toBeNull();
  });

  it('shows no banner when there is no running booking', () => {
    vi.mocked(useActiveBooking).mockReturnValue(NONE);
    render(<AppShell>x</AppShell>);
    expect(screen.queryByText('INV-9')).toBeNull();
    expect(screen.getByTestId('bottom-tab-bar')).toBeTruthy();
  });

  it('hides the banner on the bookings pages but keeps the tab bar', () => {
    vi.mocked(usePathname).mockReturnValue('/bookings');
    render(<AppShell>x</AppShell>);
    expect(screen.queryByText('INV-9')).toBeNull();
    expect(screen.getByTestId('bottom-tab-bar')).toBeTruthy();
  });

  it('hides both during the booking flow', () => {
    vi.mocked(usePathname).mockReturnValue('/booking/payment');
    render(<AppShell>x</AppShell>);
    expect(screen.queryByText('INV-9')).toBeNull();
    expect(screen.queryByTestId('bottom-tab-bar')).toBeNull();
  });
});
