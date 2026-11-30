import { cleanup, render, screen } from '@testing-library/react';
import type { IconType } from 'react-icons';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { NavTabIcon } from '@/components/layout/NavTabIcon';
import type { NavItem } from '@/components/layout/nav-config';

const state = vi.hoisted(() => ({ count: undefined as number | undefined, calls: 0 }));

vi.mock('@/lib/notifications/use-unread-count', () => ({
  useUnreadCount: () => {
    state.calls += 1;
    return { data: state.count };
  },
}));

beforeEach(() => {
  state.count = undefined;
  state.calls = 0;
});

afterEach(cleanup);

const Outline: IconType = (props) => <svg data-testid="outline" data-size={String(props.size)} className={props.className} />;
const Filled: IconType = (props) => <svg data-testid="filled" data-size={String(props.size)} className={props.className} />;

const plainTab: NavItem = { href: '/wallet', labelKey: 'wallet', icon: Outline, iconActive: Filled, activePrefixes: ['/wallet'] };
const alertsTab: NavItem = {
  href: '/notifications',
  labelKey: 'alerts',
  icon: Outline,
  iconActive: Filled,
  activePrefixes: ['/notifications'],
  showsUnreadBadge: true,
};

describe('NavTabIcon: an ordinary tab', () => {
  it('shows the outline icon when it is not the current tab, and the filled one when it is', () => {
    render(<NavTabIcon item={plainTab} active={false} size={24} className="text-slate-400" />);
    expect(screen.getByTestId('outline')).toBeTruthy();
    cleanup();
    render(<NavTabIcon item={plainTab} active size={24} className="text-green-500" />);
    expect(screen.getByTestId('filled')).toBeTruthy();
  });

  it('passes the size and the colour class on to the icon', () => {
    render(<NavTabIcon item={plainTab} active={false} size={22} className="text-slate-400" />);
    const icon = screen.getByTestId('outline');
    expect(icon.getAttribute('data-size')).toBe('22');
    expect(icon.getAttribute('class')).toContain('text-slate-400');
  });

  it('never asks for the unread count, and never shows a badge', () => {
    state.count = 5;
    render(<NavTabIcon item={plainTab} active={false} size={24} className="" />);
    expect(state.calls).toBe(0);
    expect(screen.queryByText('5')).toBeNull();
  });
});

describe('NavTabIcon: the Alerts tab', () => {
  it('shows the number of unread notifications on a red badge, and says it in words', () => {
    state.count = 3;
    render(<NavTabIcon item={alertsTab} active={false} size={24} className="" />);
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByLabelText('3 unread')).toBeTruthy();
  });

  it('shows 9+ above nine, but says the real number in words', () => {
    state.count = 12;
    render(<NavTabIcon item={alertsTab} active={false} size={24} className="" />);
    expect(screen.getByText('9+')).toBeTruthy();
    expect(screen.getByLabelText('12 unread')).toBeTruthy();
  });

  it('shows no badge when nothing is unread or the count is not known yet', () => {
    state.count = 0;
    render(<NavTabIcon item={alertsTab} active={false} size={24} className="" />);
    expect(screen.queryByLabelText(/unread/)).toBeNull();
    cleanup();
    state.count = undefined;
    render(<NavTabIcon item={alertsTab} active={false} size={24} className="" />);
    expect(screen.queryByLabelText(/unread/)).toBeNull();
  });

  it('draws the filled bell while something is unread, even when it is not the current tab', () => {
    state.count = 2;
    render(<NavTabIcon item={alertsTab} active={false} size={24} className="" />);
    expect(screen.getByTestId('filled')).toBeTruthy();
  });

  it('draws the outline bell when nothing is unread and it is not the current tab', () => {
    state.count = 0;
    render(<NavTabIcon item={alertsTab} active={false} size={24} className="" />);
    expect(screen.getByTestId('outline')).toBeTruthy();
  });

  it('draws the filled bell when it is the current tab, with or without unread notifications', () => {
    state.count = 0;
    render(<NavTabIcon item={alertsTab} active size={24} className="" />);
    expect(screen.getByTestId('filled')).toBeTruthy();
  });
});
