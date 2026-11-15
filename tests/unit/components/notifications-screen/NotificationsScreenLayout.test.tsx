import '@/lib/i18n';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NotificationsScreen } from '@/components/notifications-screen/NotificationsScreen';

const { holder } = vi.hoisted(() => ({ holder: { value: undefined as unknown } }));

vi.mock('@/components/notifications-screen/useNotificationsScreen', () => ({
  useNotificationsScreen: () => holder.value,
}));
vi.mock('@/components/notifications-screen/NotificationRow', () => ({
  NotificationRow: () => <div data-testid="row" />,
}));

function setState(overrides: Record<string, unknown> = {}) {
  holder.value = {
    status: 'ready',
    rows: [
      { kind: 'header', key: 'h1', label: 'Thu, 5 Nov' },
      { kind: 'item', key: 'i1', item: {} },
      { kind: 'item', key: 'i2', item: {} },
    ],
    emptyState: 'empty',
    filter: { type: 'all', unreadOnly: false },
    hasUnread: true,
    markingAll: false,
    hasMore: false,
    loadingMore: false,
    loadMoreFailed: false,
    retry: vi.fn(),
    clearFilters: vi.fn(),
    loadMore: vi.fn(),
    markAllRead: vi.fn(),
    openRow: vi.fn(),
    setUnreadOnly: vi.fn(),
    setType: vi.fn(),
    ...overrides,
  };
}

function renderScreen() {
  const view = render(<NotificationsScreen />);
  return { container: view.container, root: view.container.firstElementChild as HTMLElement };
}

/** The closest box around an element (itself included) that is limited to 640px wide, or null. */
function narrowColumn(element: Element | null): HTMLElement | null {
  let node: Element | null = element;
  while (node !== null) {
    if (node.classList.contains('max-w-[640px]')) return node as HTMLElement;
    node = node.parentElement;
  }
  return null;
}

function pinnedBlock(container: HTMLElement): HTMLElement {
  return container.querySelector('.sticky') as HTMLElement;
}

/** The title, the column it sits in, and the full-width bar around that column. */
function titleParts() {
  const title = screen.getByRole('heading', { level: 1, name: 'Notifications' });
  const column = title.parentElement as HTMLElement;
  return { title, column, bar: column.parentElement as HTMLElement };
}

describe('NotificationsScreen layout', () => {
  it('does not scroll the list by itself', () => {
    setState();
    const { container } = renderScreen();
    expect(container.querySelector('.overflow-y-auto')).toBeNull();
  });

  it('is not forced to window height, so the page can scroll', () => {
    setState();
    const { root } = renderScreen();
    expect(root.classList.contains('min-h-0')).toBe(false);
  });

  it('pins the title and the All / Unread chips together at the top', () => {
    setState();
    const { container } = renderScreen();
    const pinned = pinnedBlock(container);
    expect(pinned).not.toBeNull();
    expect(pinned.classList.contains('top-0')).toBe(true);
    expect(within(pinned).getByRole('heading', { level: 1, name: 'Notifications' })).toBeTruthy();
    expect(within(pinned).getByRole('button', { name: 'All' })).toBeTruthy();
    expect(within(pinned).getByRole('button', { name: 'Unread' })).toBeTruthy();
  });

  it('stacks the pinned block above the rows that scroll underneath', () => {
    setState();
    const { container } = renderScreen();
    expect(pinnedBlock(container).classList.contains('z-10')).toBe(true);
  });

  it('uses the same title style as every other page: 22px, weight 700', () => {
    setState();
    renderScreen();
    const { title } = titleParts();
    expect(title.style.fontSize).toBe('22px');
    expect(title.style.fontWeight).toBe('700');
  });

  it('lets the title bar run the full width, with its content in the 640px column', () => {
    setState();
    renderScreen();
    const { bar, column } = titleParts();
    expect(bar.style.maxWidth).toBe('');
    expect(column.style.maxWidth).toBe('640px');
  });

  it('keeps the pinned chips the width of the cards, outside the title bar', () => {
    setState();
    renderScreen();
    const chip = screen.getByRole('button', { name: 'All' });
    expect(chip.closest('.sticky')).not.toBeNull();
    const { bar } = titleParts();
    const column = narrowColumn(chip);
    expect(column).not.toBeNull();
    expect(bar.contains(column)).toBe(false);
    expect(column?.classList.contains('bg-white')).toBe(true);
  });

  it('keeps the same look: the list sits in a white column no wider than 640px', () => {
    setState();
    renderScreen();
    const column = narrowColumn(screen.getAllByTestId('row')[0] ?? null);
    expect(column).not.toBeNull();
    expect(column?.classList.contains('bg-white')).toBe(true);
  });

  it('still shows the date headers and every row', () => {
    setState();
    renderScreen();
    expect(screen.getByRole('heading', { level: 2, name: 'Thu, 5 Nov' })).toBeTruthy();
    expect(screen.getAllByTestId('row')).toHaveLength(2);
  });

  it('keeps the pinned title bar while loading', () => {
    setState({ status: 'loading', rows: [] });
    const { container } = renderScreen();
    const pinned = pinnedBlock(container);
    expect(pinned).not.toBeNull();
    expect(within(pinned).getByRole('heading', { level: 1, name: 'Notifications' })).toBeTruthy();
  });

  it('puts "Mark all read" in the title bar, and it works', () => {
    const markAllRead = vi.fn();
    setState({ markAllRead });
    renderScreen();
    const { column } = titleParts();
    fireEvent.click(within(column).getByRole('button'));
    expect(markAllRead).toHaveBeenCalledTimes(1);
  });

  it('shows nothing next to the title when there is nothing unread', () => {
    setState({ hasUnread: false });
    renderScreen();
    const { column } = titleParts();
    expect(column.children).toHaveLength(1);
  });
});
