import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';

afterEach(cleanup);

describe('PrimaryButton', () => {
  it('calls onClick when pressed', () => {
    const onClick = vi.fn();
    render(<PrimaryButton onClick={onClick}>Pay now</PrimaryButton>);
    fireEvent.click(screen.getByRole('button', { name: 'Pay now' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does nothing when disabled', () => {
    const onClick = vi.fn();
    render(
      <PrimaryButton onClick={onClick} disabled>
        Pay now
      </PrimaryButton>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Pay now' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows a spinner, stays disabled and keeps its label for screen readers while busy', () => {
    const onClick = vi.fn();
    const { container } = render(
      <PrimaryButton onClick={onClick} busy>
        Pay now
      </PrimaryButton>,
    );
    const button = screen.getByRole('button', { name: 'Pay now' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(container.querySelector('.animate-spin')).toBeTruthy();
    expect(screen.getByText('Pay now').className).toContain('sr-only');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('lets a screen adjust the roundness and padding', () => {
    render(<PrimaryButton className="rounded-[16px] px-8">Go</PrimaryButton>);
    const classes = screen.getByRole('button', { name: 'Go' }).className;
    expect(classes).toContain('rounded-[16px]');
    expect(classes).not.toContain('rounded-[14px]');
    expect(classes).toContain('px-8');
    expect(classes).not.toContain('px-6');
  });

  it('keeps an icon and a label side by side with a gap', () => {
    render(
      <PrimaryButton>
        <svg aria-hidden="true" />
        Go
      </PrimaryButton>,
    );
    const label = screen.getByText('Go');
    expect(label.className).toContain('inline-flex');
    expect(label.className).toContain('gap-2');
  });
});
