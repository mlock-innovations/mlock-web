import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { NoConnectionScreen } from '@/components/feedback/NoConnectionScreen';

afterEach(cleanup);

describe('NoConnectionScreen', () => {
  it('shows the standard offline message and a Try Again button', () => {
    render(<NoConnectionScreen onRetry={vi.fn()} isRetrying={false} />);
    expect(screen.getByRole('heading', { name: 'No Internet Connection' })).toBeTruthy();
    expect(screen.getByText('Please check your connection and try again.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try Again' })).toBeTruthy();
  });

  it('shows a custom title and message when given', () => {
    render(
      <NoConnectionScreen
        onRetry={vi.fn()}
        isRetrying={false}
        title="Can't reach MLock"
        message="Your account is safe."
      />,
    );
    expect(screen.getByRole('heading', { name: "Can't reach MLock" })).toBeTruthy();
    expect(screen.getByText('Your account is safe.')).toBeTruthy();
    expect(screen.queryByText('No Internet Connection')).toBeNull();
  });

  it('calls onRetry when Try Again is pressed', () => {
    const onRetry = vi.fn();
    render(<NoConnectionScreen onRetry={onRetry} isRetrying={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('is disabled and shows a spinner while retrying', () => {
    const onRetry = vi.fn();
    const { container } = render(<NoConnectionScreen onRetry={onRetry} isRetrying />);
    const button = screen.getByRole('button', { name: 'Try Again' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(container.querySelector('.animate-spin')).toBeTruthy();
    fireEvent.click(button);
    expect(onRetry).not.toHaveBeenCalled();
  });
});
