import '@/lib/i18n';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingHistoryList } from '@/components/booking-screen/BookingHistoryList';

const { holder } = vi.hoisted(() => ({ holder: { value: undefined as unknown } }));

vi.mock('@/lib/bookings/use-booking-history', () => ({
  useBookingHistory: () => holder.value,
}));
vi.mock('@/lib/bookings/history-rows', () => ({
  buildHistoryRows: () => [
    { kind: 'header', key: 'h1', label: 'Thu, 5 Nov' },
    { kind: 'booking', key: 'b1', booking: {} },
  ],
}));
vi.mock('@/components/booking-screen/HistoryRow', () => ({
  HistoryRow: () => <div data-testid="history-row" />,
}));

interface Captured {
  callback: (entries: Array<{ isIntersecting: boolean }>) => void;
  options: IntersectionObserverInit | undefined;
}

const captured: Captured[] = [];

class FakeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  constructor(callback: Captured['callback'], options?: IntersectionObserverInit) {
    captured.push({ callback, options });
  }
}

function setState(overrides: Record<string, unknown> = {}) {
  const fetchNextPage = vi.fn();
  holder.value = {
    data: { pages: [] },
    isPending: false,
    isError: false,
    hasNextPage: true,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    fetchNextPage,
    refetch: vi.fn(),
    ...overrides,
  };
  return { fetchNextPage };
}

beforeEach(() => {
  captured.length = 0;
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('BookingHistoryList loading more', () => {
  it('watches the browser window, not an inner box', () => {
    setState();
    render(
      <div data-history-scroll>
        <BookingHistoryList />
      </div>,
    );
    expect(captured).toHaveLength(1);
    expect(captured[0]?.options?.root ?? null).toBeNull();
  });

  it('asks for the next page when the end of the list comes into view', () => {
    const { fetchNextPage } = setState();
    render(<BookingHistoryList />);
    captured[0]?.callback([{ isIntersecting: true }]);
    expect(fetchNextPage).toHaveBeenCalledTimes(1);
  });

  it('watches nothing when there is no next page', () => {
    setState({ hasNextPage: false });
    render(<BookingHistoryList />);
    expect(captured).toHaveLength(0);
  });

  it('starts loading 300px before the end of the list reaches the screen', () => {
    setState();
    render(<BookingHistoryList />);
    expect(captured[0]?.options?.rootMargin).toBe('0px 0px 300px 0px');
  });
});
