import { act, cleanup, renderHook } from '@testing-library/react';
import i18n from 'i18next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import type { DialogOptions } from '@/components/dialogs/AppDialog';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import type { Check } from '@/lib/money-flow/booking-gates/booking-gate';
import type { StationDetail } from '@/lib/stations/types';
import { useBookNow } from '@/lib/stations/use-book-now';
import { useGateChecks } from '@/lib/stations/use-gate-checks';

const { router, show } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), back: vi.fn() },
  show: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/components/dialogs/AppDialog', () => ({ useAppDialog: () => ({ show }) }));
vi.mock('@/lib/stations/use-gate-checks', () => ({ useGateChecks: vi.fn() }));

const T = en.bookingGate;
const recheck = vi.fn();
const ALL_DAY = { open: '00:00', close: '23:59' };
const OPEN_EVERY_DAY = {
  monday: ALL_DAY,
  tuesday: ALL_DAY,
  wednesday: ALL_DAY,
  thursday: ALL_DAY,
  friday: ALL_DAY,
  saturday: ALL_DAY,
  sunday: ALL_DAY,
};

function station(overrides: Partial<StationDetail> = {}): StationDetail {
  return {
    id: 's1',
    name: 'Station One',
    addressLine1: '1 Main Road',
    addressLine2: null,
    area: 'Central',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452001',
    latitude: null,
    longitude: null,
    status: 'active',
    isIndoor: true,
    contactPhone: null,
    operatingHours: OPEN_EVERY_DAY,
    photos: [],
    amenities: [],
    ...overrides,
  };
}

function setup(stationValue: StationDetail | undefined, activeBooking: Check = 'no', pendingDue: Check = 'no') {
  vi.mocked(useGateChecks).mockReturnValue({ activeBooking, pendingDue, recheck });
  return renderHook(() => useBookNow(stationValue, new Date()));
}

function press(result: { current: { onBookNow: () => void } }) {
  act(() => {
    result.current.onBookNow();
  });
}

function shownDialog(): DialogOptions {
  const options = show.mock.calls[0]?.[0] as DialogOptions | undefined;
  if (options === undefined) throw new Error('No dialog was shown');
  return options;
}

beforeEach(async () => {
  await i18n.changeLanguage('en');
  show.mockReset();
  recheck.mockReset();
  router.push.mockReset();
});

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

describe('useBookNow', () => {
  it('opens the locker picker, with no dialog, when nothing stops the booking', () => {
    const { result } = setup(station());
    expect(result.current.pickerOpen).toBe(false);
    press(result);
    expect(result.current.pickerOpen).toBe(true);
    expect(show).not.toHaveBeenCalled();
  });

  it('does nothing before the station has loaded', () => {
    const { result } = setup(undefined);
    press(result);
    expect(result.current.pickerOpen).toBe(false);
    expect(show).not.toHaveBeenCalled();
  });

  it('says so, with a plain OK dialog, when the station is under maintenance', () => {
    const { result } = setup(station({ status: 'maintenance' }));
    press(result);
    expect(result.current.pickerOpen).toBe(false);
    expect(shownDialog().title).toBe(T.maintenanceTitle);
    expect(shownDialog().message).toBe(T.maintenanceBody);
    expect(shownDialog().buttons).toBeUndefined();
  });

  it('says so when the station is inactive', () => {
    const { result } = setup(station({ status: 'inactive' }));
    press(result);
    expect(shownDialog().title).toBe(T.inactiveTitle);
  });

  it('says so when the station is outside its opening hours', () => {
    const { result } = setup(station({ operatingHours: {} }));
    press(result);
    expect(result.current.pickerOpen).toBe(false);
    expect(shownDialog().title).toBe(T.closedTitle);
  });

  it('writes the dialog in Hindi when the app is in Hindi', async () => {
    await i18n.changeLanguage('hi');
    const { result } = setup(station({ status: 'maintenance' }));
    press(result);
    expect(shownDialog().title).toBe(hi.bookingGate.maintenanceTitle);
    expect(shownDialog().message).toBe(hi.bookingGate.maintenanceBody);
  });

  it('with a booking already running, offers View Booking, which opens the bookings page', () => {
    const { result } = setup(station(), 'yes');
    press(result);
    expect(result.current.pickerOpen).toBe(false);
    expect(shownDialog().title).toBe(T.activeBookingTitle);
    const buttons = shownDialog().buttons ?? [];
    expect(buttons.map((button) => button.text)).toEqual([T.activeBookingAction, en.common.cancel]);
    expect(buttons[1]?.style).toBe('cancel');
    buttons[0]?.onPress?.();
    expect(router.push).toHaveBeenCalledWith('/bookings');
  });

  it('with unpaid charges, offers View Charges, which opens the outstanding charges page', () => {
    const { result } = setup(station(), 'no', 'yes');
    press(result);
    expect(shownDialog().title).toBe(T.pendingDueTitle);
    const buttons = shownDialog().buttons ?? [];
    expect(buttons[0]?.text).toBe(T.pendingDueAction);
    buttons[0]?.onPress?.();
    expect(router.push).toHaveBeenCalledWith('/outstanding-charges');
  });

  it('when the account checks are not known, never opens the picker and offers Try again, which asks again', () => {
    const { result } = setup(station(), 'unknown', 'no');
    press(result);
    expect(result.current.pickerOpen).toBe(false);
    expect(shownDialog().title).toBe(T.unverifiedTitle);
    const buttons = shownDialog().buttons ?? [];
    expect(buttons[0]?.text).toBe(T.unverifiedAction);
    buttons[0]?.onPress?.();
    expect(recheck).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('puts the station reasons before the account reasons', () => {
    const { result } = setup(station({ status: 'maintenance' }), 'yes', 'yes');
    press(result);
    expect(shownDialog().title).toBe(T.maintenanceTitle);
  });
});
