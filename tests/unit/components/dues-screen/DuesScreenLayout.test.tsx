import '@/lib/i18n';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DuesScreen } from '@/components/dues-screen/DuesScreen';
import type { DuesScreenModel } from '@/components/dues-screen/useDuesScreen';

const { holder } = vi.hoisted(() => ({ holder: { value: undefined as unknown } }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn(), push: vi.fn() }) }));
vi.mock('@/components/dues-screen/useDuesScreen', () => ({ useDuesScreen: () => holder.value }));

function ready(): DuesScreenModel {
  return {
    status: 'ready',
    retry: vi.fn(),
    pending: [],
    pendingTotalPaise: 0,
    historyRows: [],
    wallet: { balancePaise: 5000, isLocked: false, updatedAt: null },
    busy: null,
    confirming: false,
    payWithWallet: vi.fn(),
    payWithRazorpay: vi.fn(),
    locale: 'en-IN',
  };
}

function renderScreen() {
  holder.value = ready();
  const view = render(<DuesScreen />);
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

afterEach(cleanup);

describe('DuesScreen layout and header', () => {
  it('uses the shared title style, in a 640px column', () => {
    renderScreen();
    const title = screen.getByRole('heading', { level: 1, name: 'Outstanding Charges' });
    expect(title.style.fontSize).toBe('22px');
    expect(title.style.fontWeight).toBe('700');
    expect((title.parentElement as HTMLElement).style.maxWidth).toBe('640px');
  });

  it('pins the title bar at the top', () => {
    renderScreen();
    const title = screen.getByRole('heading', { level: 1, name: 'Outstanding Charges' });
    expect(((title.parentElement as HTMLElement).parentElement as HTMLElement).style.position).toBe('sticky');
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
    const column = wideColumn(screen.getByText("You're all clear"));
    expect(column).not.toBeNull();
    expect(column?.classList.contains('bg-white')).toBe(true);
  });

  it('still says everything is clear when nothing is owed', () => {
    renderScreen();
    expect(screen.getByText("You're all clear")).toBeTruthy();
  });
});
