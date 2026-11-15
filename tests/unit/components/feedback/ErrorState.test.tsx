import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { ErrorState } from '@/components/feedback/ErrorState';
import { ApiError } from '@/lib/api-error';

afterEach(cleanup);

const offline = new ApiError(0, "You're not connected to the internet. Check your connection and try again.", undefined, {
  isNetwork: true,
});
const serverProblem = new ApiError(500, "Something went wrong on our end — this isn't your fault. Please try again in a moment.");

describe('ErrorState', () => {
  it('says the person is offline when the request never got an answer', () => {
    render(<ErrorState error={offline} onRetry={vi.fn()} />);
    expect(screen.getByRole('heading', { name: "You're offline" })).toBeTruthy();
    expect(screen.getByText(offline.message)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  it("says it couldn't load for any other failure, using the message the app wrote", () => {
    render(<ErrorState error={serverProblem} onRetry={vi.fn()} />);
    expect(screen.getByRole('heading', { name: "Couldn't load this" })).toBeTruthy();
    expect(screen.getByText(serverProblem.message)).toBeTruthy();
  });

  it('never shows the text of an unknown error', () => {
    render(<ErrorState error={new Error('[auth/internal-error] secret library detail')} onRetry={vi.fn()} />);
    expect(screen.queryByText(/secret library detail/)).toBeNull();
    expect(screen.getByText('Something went wrong. Please try again.')).toBeTruthy();
  });

  it('calls onRetry when Try again is pressed', () => {
    const onRetry = vi.fn();
    render(<ErrorState error={offline} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('is disabled and shows a spinner while retrying', () => {
    const onRetry = vi.fn();
    const { container } = render(<ErrorState error={offline} onRetry={onRetry} isRetrying />);
    const button = screen.getByRole('button', { name: 'Try again' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(container.querySelector('.animate-spin')).toBeTruthy();
    fireEvent.click(button);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('has a compact version: one line with the message and a Retry button, no heading', () => {
    const onRetry = vi.fn();
    render(<ErrorState error={serverProblem} onRetry={onRetry} compact />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText(serverProblem.message)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('disables the compact Retry button and shows a spinner while retrying', () => {
    const { container } = render(<ErrorState error={serverProblem} onRetry={vi.fn()} compact isRetrying />);
    expect((screen.getByRole('button', { name: 'Retry' }) as HTMLButtonElement).disabled).toBe(true);
    expect(container.querySelector('.animate-spin')).toBeTruthy();
  });
});
