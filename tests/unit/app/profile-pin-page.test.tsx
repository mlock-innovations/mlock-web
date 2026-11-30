import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import ProfilePinPage from '@/app/(app)/profile/pin/page';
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
const mutateAsync = vi.fn();

function open(query: string) {
  search.value = query;
  vi.mocked(useSavePin).mockReturnValue({ mutateAsync, isPending: false } as unknown as ReturnType<typeof useSavePin>);
  render(<ProfilePinPage />);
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

describe('profile PIN page', () => {
  it('creates a PIN when the link says create, or says nothing', () => {
    open('mode=create');
    expect(screen.getByText(T.screenTitleCreate)).toBeTruthy();
    cleanup();
    open('');
    expect(screen.getByText(T.screenTitleCreate)).toBeTruthy();
  });

  it('changes the PIN when the link says change', () => {
    open('mode=change');
    expect(screen.getByText(T.screenTitleChange)).toBeTruthy();
  });

  it('goes to the profile with the back arrow', () => {
    open('mode=change');
    fireEvent.click(screen.getByRole('button', { name: en.common.back }));
    expect(router.push).toHaveBeenCalledWith('/profile');
  });

  it('after saving, returns to the profile, replacing this page', async () => {
    open('mode=change');
    fireEvent.change(screen.getByLabelText(T.enterLabel), { target: { value: '654321' } });
    fireEvent.change(screen.getByLabelText(T.confirmLabel), { target: { value: '654321' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: T.save }));
    });
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(mutateAsync).toHaveBeenCalledWith('654321');
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith('/profile');
  });
});
