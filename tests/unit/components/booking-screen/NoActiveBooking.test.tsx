import '@/lib/i18n';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NoActiveBooking } from '@/components/booking-screen/NoActiveBooking';

vi.mock('@/components/booking-screen/BookingHistoryList', () => ({
  BookingHistoryList: () => <div data-testid="history" />,
}));

function renderScreen() {
  const view = render(<NoActiveBooking bookHref="/dashboard" />);
  return { container: view.container, root: view.container.firstElementChild as HTMLElement };
}

/** The closest box around an element (itself included) that is limited to 640px wide, or null. */
function wideColumn(element: Element | null): HTMLElement | null {
  let node: Element | null = element;
  while (node !== null) {
    if (node.classList.contains('max-w-[640px]')) return node as HTMLElement;
    node = node.parentElement;
  }
  return null;
}

function titleParts() {
  const title = screen.getByRole('heading', { level: 1, name: 'My Bookings' });
  const column = title.parentElement as HTMLElement;
  return { title, column, bar: column.parentElement as HTMLElement };
}

describe('NoActiveBooking', () => {
  it('uses the shared title style, in a 640px column', () => {
    renderScreen();
    const { title, column } = titleParts();
    expect(title.style.fontSize).toBe('22px');
    expect(title.style.fontWeight).toBe('700');
    expect(column.style.maxWidth).toBe('640px');
  });

  it('pins the title bar at the top', () => {
    renderScreen();
    expect(titleParts().bar.style.position).toBe('sticky');
  });

  it('does not scroll the list by itself', () => {
    const { container } = renderScreen();
    expect(container.querySelector('.overflow-y-auto')).toBeNull();
    expect(container.querySelector('[data-history-scroll]')).toBeNull();
  });

  it('is not forced to window height, so the page can scroll', () => {
    const { root } = renderScreen();
    expect(root.classList.contains('min-h-0')).toBe(false);
  });

  it('keeps the content in a white column no wider than 640px', () => {
    renderScreen();
    const column = wideColumn(screen.getByRole('link', { name: 'Book a Locker' }));
    expect(column).not.toBeNull();
    expect(column?.classList.contains('bg-white')).toBe(true);
  });

  it('still shows the no-active-booking band, the Book a Locker link and the past bookings', () => {
    renderScreen();
    expect(screen.getByRole('heading', { level: 2, name: 'No active booking' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Book a Locker' }).getAttribute('href')).toBe('/dashboard');
    expect(screen.getByRole('heading', { level: 2, name: 'Past Bookings' })).toBeTruthy();
    expect(screen.getByTestId('history')).toBeTruthy();
  });
});
