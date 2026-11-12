import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { VerifyEmailScreen } from '@/components/verify-email-screen/VerifyEmailScreen';
import { useVerifyEmailScreen } from '@/components/verify-email-screen/useVerifyEmailScreen';
import type { VerifyEmailScreenModel } from '@/components/verify-email-screen/useVerifyEmailScreen';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock('@/components/verify-email-screen/useVerifyEmailScreen', () => ({ useVerifyEmailScreen: vi.fn() }));

const T = en.verifyEmail;

function renderScreen() {
  const model: VerifyEmailScreenModel = {
    view: 'intro',
    email: 'a@b.com',
    retry: vi.fn(),
    code: '',
    problem: null,
    note: null,
    secondsLeft: 0,
    sending: false,
    verifying: false,
    sendCode: vi.fn().mockResolvedValue(undefined),
    changeCode: vi.fn().mockResolvedValue(undefined),
  };
  vi.mocked(useVerifyEmailScreen).mockReturnValue(model);
  const view = render(<VerifyEmailScreen />);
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

describe('VerifyEmailScreen layout and header', () => {
  it('uses the shared title style, in a 640px column', () => {
    renderScreen();
    const title = screen.getByRole('heading', { level: 1, name: T.title });
    expect(title.style.fontSize).toBe('22px');
    expect(title.style.fontWeight).toBe('700');
    expect((title.parentElement as HTMLElement).style.maxWidth).toBe('640px');
  });

  it('pins the title bar at the top', () => {
    renderScreen();
    const title = screen.getByRole('heading', { level: 1, name: T.title });
    expect(((title.parentElement as HTMLElement).parentElement as HTMLElement).style.position).toBe('sticky');
  });

  it('has exactly one level-1 heading: the page title', () => {
    renderScreen();
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).toBe(T.title);
  });

  it('makes the content heading a level-2 heading', () => {
    renderScreen();
    expect(screen.getByRole('heading', { level: 2, name: T.titleIntro })).toBeTruthy();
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
    const column = wideColumn(screen.getByRole('heading', { level: 2, name: T.titleIntro }));
    expect(column).not.toBeNull();
    expect(column?.classList.contains('bg-white')).toBe(true);
  });

  it('keeps the action bar stuck to the bottom of the window', () => {
    renderScreen();
    const bar = screen.getByRole('button', { name: T.sendCode }).parentElement as HTMLElement;
    expect(bar.classList.contains('sticky')).toBe(true);
    expect(bar.classList.contains('bottom-0')).toBe(true);
  });

  it('still shows the Send code button', () => {
    renderScreen();
    expect(screen.getByRole('button', { name: T.sendCode })).toBeTruthy();
  });
});
