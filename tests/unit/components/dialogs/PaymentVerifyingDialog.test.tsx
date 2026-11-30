import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { PaymentVerifyingDialog } from '@/components/dialogs/PaymentVerifyingDialog';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('PaymentVerifyingDialog', () => {
  it('shows nothing while not visible', () => {
    render(<PaymentVerifyingDialog visible={false} status="verifying" amountPaise={10000} onDismiss={vi.fn()} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says the payment is being confirmed, with the amount, and has no button', () => {
    render(<PaymentVerifyingDialog visible status="verifying" amountPaise={10000} onDismiss={vi.fn()} />);
    expect(screen.getByRole('dialog', { name: 'Confirming your payment' })).toBeTruthy();
    expect(screen.getByText(/Adding ₹100 to your wallet/)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('confirms the money was added, then closes itself after 1.8 seconds', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<PaymentVerifyingDialog visible status="success" amountPaise={10050} onDismiss={onDismiss} />);
    expect(screen.getByRole('dialog', { name: 'Money added' })).toBeTruthy();
    expect(screen.getByText('₹100.50 has been added to your wallet.')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1799);
    });
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('explains a slow top-up and lets the person press OK', () => {
    const onDismiss = vi.fn();
    render(<PaymentVerifyingDialog visible status="error" amountPaise={10000} onDismiss={onDismiss} />);
    expect(screen.getByRole('dialog', { name: 'Top-up processing' })).toBeTruthy();
    expect(screen.getByText(/taking longer than usual/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('shows a custom error message instead of the standard one', () => {
    render(
      <PaymentVerifyingDialog
        visible
        status="error"
        amountPaise={10000}
        errorMessage="Please contact support with your payment reference."
        onDismiss={vi.fn()}
      />,
    );
    expect(screen.getByText('Please contact support with your payment reference.')).toBeTruthy();
    expect(screen.queryByText(/taking longer than usual/)).toBeNull();
  });

  it('cannot be dismissed with Escape while confirming', () => {
    const onDismiss = vi.fn();
    render(<PaymentVerifyingDialog visible status="verifying" amountPaise={10000} onDismiss={onDismiss} />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('can be dismissed with Escape once it has turned into the error state', () => {
    const onDismiss = vi.fn();
    render(<PaymentVerifyingDialog visible status="error" amountPaise={10000} onDismiss={onDismiss} />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
