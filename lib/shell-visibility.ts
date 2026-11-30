// Which parts of the app frame are visible on which page. The rules follow the phone app: the tab bar and
// the active-booking banner disappear while someone is in the middle of booking a locker or setting a PIN,
// and the banner also disappears on the Bookings tab, which already shows that booking in full.

const FLOW_PREFIXES = ['/booking', '/profile/pin', '/profile/verify-email'] as const;
const BANNER_HIDDEN_PREFIXES = ['/bookings'] as const;

function isUnder(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isTabActive(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => isUnder(pathname, prefix));
}

export function isBookingFlow(pathname: string): boolean {
  return FLOW_PREFIXES.some((prefix) => isUnder(pathname, prefix));
}

export function shellChrome(pathname: string): { showTabBar: boolean; showBanner: boolean } {
  if (isBookingFlow(pathname)) return { showTabBar: false, showBanner: false };
  return {
    showTabBar: true,
    showBanner: !BANNER_HIDDEN_PREFIXES.some((prefix) => isUnder(pathname, prefix)),
  };
}
