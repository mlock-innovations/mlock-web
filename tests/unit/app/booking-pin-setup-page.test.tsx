import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import BookingPinSetupPage from '@/app/(app)/booking/pin-setup/page';
import { durationHref, pinSetupHref } from '@/lib/booking-flow/routes';
import type { LockerSelection } from '@/lib/booking-flow/selection';
import { useSavePin } from '@/lib/pin/use-save-pin';

const { router, search } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), back: vi.fn() },
  search: { value: '' },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(search.value),
}));
vi.mock('@/lib/pin/use-save-pin', () => ({ useSavePin: vi.fn() }));

const T = en.pin;
const SELECTION: LockerSelection = { stationId: 's1', lockerId: 'l1', lockerNumber: 'A1', lockerSize: 'small', lockerName: '' };
const mutateAsync = vi.fn();

function open(href: string) {
  search.value = href.split('?')[1] ?? '';
  vi.mocked(useSavePin).mockReturnValue({ mutateAsync, isPending: false } as unknown as ReturnType<typeof useSavePin>);
  render(<BookingPinSetupPage />);
}

async function savePin() {
  fireEvent.change(screen.getByLabelText(T.enterLabel), { target: { value: '123456' } });
  fireEvent.change(screen.getByLabelText(T.confirmLabel), { target: { value: '123456' } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: T.save }));
  });
  act(() => {
    vi.advanceTimersByTime(900);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  mutateAsync.mockReset();
  mutateAsync.mockResolvedValue(undefined);
  router.push.mockReset();
  router.replace.mockReset();
  router.back.mockReset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('booking PIN setup page', () => {
  it('asks for a new PIN when the link says create', () => {
    open(pinSetupHref('create', SELECTION));
    expect(screen.getByText(T.screenTitleCreate)).toBeTruthy();
  });

  it('asks for a replacement PIN when the link says change', () => {
    open(pinSetupHref('change', SELECTION));
    expect(screen.getByText(T.screenTitleChange)).toBeTruthy();
  });

  it('treats a link with no mode as creating a PIN', () => {
    open(pinSetupHref('create', SELECTION).replace('&mode=create', ''));
    expect(screen.getByText(T.screenTitleCreate)).toBeTruthy();
  });

  it('goes back to the previous page with the back arrow', () => {
    open(pinSetupHref('create', SELECTION));
    fireEvent.click(screen.getByRole('button', { name: en.common.back }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('after saving, goes on to choosing the duration for the same locker, with a phone, replacing this page', async () => {
    open(pinSetupHref('create', SELECTION));
    await savePin();
    expect(mutateAsync).toHaveBeenCalledWith('123456');
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith(durationHref(SELECTION, true));
    expect(router.push).not.toHaveBeenCalled();
  });

  it('says so, and shows no PIN boxes, when the locker is missing from the link', () => {
    open('/booking/pin-setup?stationId=s1&mode=create');
    expect(screen.getByText(T.invalidLink)).toBeTruthy();
    expect(screen.queryByLabelText(T.enterLabel)).toBeNull();
  });
});
