import { cleanup, render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { BottomTabBar } from '@/components/layout/BottomTabBar';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

const unread = vi.hoisted(() => ({ count: undefined as number | undefined }));

vi.mock('@/lib/notifications/use-unread-count', () => ({ useUnreadCount: () => ({ data: unread.count }) }));

beforeEach(() => {
  vi.mocked(usePathname).mockReturnValue('/dashboard');
  unread.count = undefined;
});

afterEach(cleanup);

describe('BottomTabBar', () => {
  it('shows the five tabs as links in order', () => {
    render(<BottomTabBar />);
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard',
      '/bookings',
      '/wallet',
      '/notifications',
      '/profile',
    ]);
    expect(links.map((link) => link.textContent)).toEqual(['Home', 'Bookings', 'Wallet', 'Alerts', 'Profile']);
  });

  it('marks only the current tab as the current page, in green', () => {
    render(<BottomTabBar />);
    const current = screen.getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent).toBe('Home');
    expect(current[0]?.querySelector('svg')?.getAttribute('class')).toContain('text-green-500');
  });

  it('shows the other tabs in grey', () => {
    render(<BottomTabBar />);
    const wallet = screen.getByRole('link', { name: 'Wallet' });
    expect(wallet.getAttribute('aria-current')).toBeNull();
    expect(wallet.querySelector('svg')?.getAttribute('class')).toContain('text-slate-400');
  });

  it('keeps a tab active on the pages below it', () => {
    vi.mocked(usePathname).mockReturnValue('/bookings/b1');
    render(<BottomTabBar />);
    expect(screen.getByRole('link', { name: 'Bookings' }).getAttribute('aria-current')).toBe('page');
  });

  it('shows the unread count on the Alerts tab', () => {
    unread.count = 4;
    render(<BottomTabBar />);
    expect(screen.getByLabelText('4 unread')).toBeTruthy();
  });

  it('shows no badge on the Alerts tab when nothing is unread', () => {
    unread.count = 0;
    render(<BottomTabBar />);
    expect(screen.queryByLabelText(/unread/)).toBeNull();
  });

  it('marks Alerts as the current tab on the Notifications page', () => {
    vi.mocked(usePathname).mockReturnValue('/notifications');
    render(<BottomTabBar />);
    expect(screen.getByRole('link', { name: 'Alerts' }).getAttribute('aria-current')).toBe('page');
  });
});
