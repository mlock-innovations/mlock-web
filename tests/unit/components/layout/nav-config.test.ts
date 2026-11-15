import { describe, expect, it } from 'vitest';
import { NAV_ITEMS } from '@/components/layout/nav-config';
import { isTabActive } from '@/lib/shell-visibility';

const tabsFor = (pathname: string): string[] =>
  NAV_ITEMS.filter((item) => isTabActive(pathname, item.activePrefixes)).map((item) => item.labelKey);

describe('NAV_ITEMS', () => {
  it('lists the tabs in the phone app order, with Alerts where Saved used to be', () => {
    expect(NAV_ITEMS.map((item) => [item.labelKey, item.href])).toEqual([
      ['home', '/dashboard'],
      ['bookings', '/bookings'],
      ['wallet', '/wallet'],
      ['alerts', '/notifications'],
      ['profile', '/profile'],
    ]);
  });

  it.each([
    ['/dashboard', 'home'],
    ['/station/abc', 'home'],
    ['/bookings', 'bookings'],
    ['/bookings/b1', 'bookings'],
    ['/wallet', 'wallet'],
    ['/wallet/tx1', 'wallet'],
    ['/notifications', 'alerts'],
    ['/profile', 'profile'],
    ['/profile/pin', 'profile'],
    ['/saved', 'profile'],
    ['/outstanding-charges', 'profile'],
  ])('%s belongs to the %s tab, and to no other', (pathname, tab) => {
    expect(tabsFor(pathname)).toEqual([tab]);
  });
});
