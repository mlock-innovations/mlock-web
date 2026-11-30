import { describe, expect, it } from 'vitest';
import { isBookingFlow, isTabActive, shellChrome } from '@/lib/shell-visibility';

describe('isTabActive', () => {
  it('matches the page itself and the pages below it', () => {
    expect(isTabActive('/bookings', ['/bookings'])).toBe(true);
    expect(isTabActive('/bookings/b1', ['/bookings'])).toBe(true);
  });

  it('does not match a page that only starts with the same letters', () => {
    expect(isTabActive('/bookings', ['/booking'])).toBe(false);
    expect(isTabActive('/walletx', ['/wallet'])).toBe(false);
  });

  it('keeps Home active on the station pages', () => {
    expect(isTabActive('/station/s1', ['/dashboard', '/station'])).toBe(true);
    expect(isTabActive('/wallet', ['/dashboard', '/station'])).toBe(false);
  });
});

describe('isBookingFlow', () => {
  it.each([
    ['/booking/duration', true],
    ['/booking/payment', true],
    ['/booking/confirmed', true],
    ['/profile/pin', true],
    ['/profile/verify-email', true],
    ['/bookings', false],
    ['/bookings/b1', false],
    ['/profile', false],
    ['/dashboard', false],
  ])('%s -> %s', (path, expected) => {
    expect(isBookingFlow(path)).toBe(expected);
  });
});

describe('shellChrome', () => {
  it.each([
    ['/dashboard', true, true],
    ['/wallet', true, true],
    ['/station/s1', true, true],
    ['/bookings', true, false],
    ['/bookings/b1', true, false],
    ['/booking/payment', false, false],
    ['/profile/pin', false, false],
  ])('%s -> tab bar %s, banner %s', (path, tabBar, banner) => {
    expect(shellChrome(path)).toEqual({ showTabBar: tabBar, showBanner: banner });
  });
});
