import '@/lib/i18n';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingDetailScreen } from '@/components/booking-screen/BookingDetailScreen';

const { detail, router } = vi.hoisted(() => ({
  detail: { value: undefined as unknown },
  router: { back: vi.fn(), push: vi.fn() },
}));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/bookings/use-booking-detail', () => ({ useBookingDetail: () => detail.value }));
vi.mock('@/lib/bookings/use-locker-specs', () => ({ useLockerSpecs: () => ({ data: undefined }) }));
vi.mock('@/lib/stations/use-station-detail', () => ({ useStationDetail: () => ({ data: undefined }) }));
vi.mock('@/lib/bookings/detail-facts', () => ({
  shortBookingId: () => 'ABC12345',
  statusLook: () => ({ labelKey: null }),
  wasPaid: () => false,
}));
vi.mock('@/lib/bookings/detail-dates', () => ({ detailDate: () => '05 Nov 2026', detailLocale: () => 'en-IN' }));
vi.mock('@/lib/bookings/screen-facts', () => ({ receiptTotals: () => ({ overtimePaise: 0, totalPaise: 0 }) }));
vi.mock('@/components/booking-screen/DetailHero', () => ({ DetailHero: () => <div data-testid="hero" /> }));
vi.mock('@/components/booking-screen/TimelineSection', () => ({ TimelineSection: () => <div data-testid="timeline" /> }));

const refetch = vi.fn();

function setReady(): void {
  detail.value = {
    data: {
      booking: { id: 'b1', status: 'cancelled', createdAt: '2026-11-05T07:00:00Z', finalAmountPaise: 0, invoiceNumber: '', stationId: 's1', lockerId: 'l1' },
      events: [],
    },
    isError: false,
    refetch,
  };
}

function renderScreen() {
  const view = render(<BookingDetailScreen bookingId="b1" />);
  return { container: view.container, root: view.container.firstElementChild as HTMLElement };
}

function wideColumn(element: Element | null): HTMLElement | null {
  let node: Element | null = element;
  while (node !== null) {
    if (node.classList.contains('max-w-[640px]')) return node as HTMLElement;
    node = node.parentElement;
  }
  return null;
}

function setHistoryLength(length: number): void {
  Object.defineProperty(window.history, 'length', { configurable: true, value: length });
}

beforeEach(() => {
  router.back.mockClear();
  router.push.mockClear();
  refetch.mockClear();
  setReady();
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window.history, 'length');
});

describe('BookingDetailScreen layout and header', () => {
  it('uses the shared title style, in a 640px column', () => {
    renderScreen();
    const title = screen.getByRole('heading', { level: 1, name: 'My Bookings' });
    expect(title.style.fontSize).toBe('22px');
    expect(title.style.fontWeight).toBe('700');
    expect((title.parentElement as HTMLElement).style.maxWidth).toBe('640px');
  });

  it('pins the title bar at the top', () => {
    renderScreen();
    const title = screen.getByRole('heading', { level: 1, name: 'My Bookings' });
    expect(((title.parentElement as HTMLElement).parentElement as HTMLElement).style.position).toBe('sticky');
  });

  it('goes back in the browser history when there is a page to go back to', () => {
    setHistoryLength(3);
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('goes to the Bookings page when the page was opened directly', () => {
    setHistoryLength(1);
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(router.push).toHaveBeenCalledWith('/bookings');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('does not scroll the content in an inner box', () => {
    const { container } = renderScreen();
    expect(container.querySelector('.overflow-y-auto')).toBeNull();
  });

  it('is not forced to window height, so the page can scroll', () => {
    const { root } = renderScreen();
    expect(root.classList.contains('min-h-0')).toBe(false);
  });

  it('keeps the content in a white column no wider than 640px', () => {
    renderScreen();
    const column = wideColumn(screen.getByTestId('hero'));
    expect(column).not.toBeNull();
    expect(column?.classList.contains('bg-white')).toBe(true);
  });

  it('still shows the hero and the timeline', () => {
    renderScreen();
    expect(screen.getByTestId('hero')).toBeTruthy();
    expect(screen.getByTestId('timeline')).toBeTruthy();
  });

  it('still says it could not load, and retries when asked', () => {
    detail.value = { data: undefined, isError: true, refetch };
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('still shows a spinner while the booking loads', () => {
    detail.value = { data: undefined, isError: false, refetch };
    renderScreen();
    expect(screen.getByRole('status', { name: 'Loading...' })).toBeTruthy();
  });
});
