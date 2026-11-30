import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { SelectionBar } from '@/components/stations/locker-picker/SelectionBar';
import type { Locker } from '@/lib/stations/types';

afterEach(cleanup);

const locker = { id: 'l-1', lockerNumber: 'A1', size: 'small', displayName: 'Small' } as Locker;

describe('SelectionBar', () => {
  it('shows only the hint until a locker is chosen', () => {
    render(<SelectionBar selected={null} onContinue={() => undefined} />);
    expect(screen.getByText('Tap a free locker to select it')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the choice and a Continue button that passes the locker on', () => {
    const onContinue = vi.fn();
    render(<SelectionBar selected={locker} onContinue={onContinue} />);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalledWith(locker);
  });

  it('keeps Continue enabled, because nothing is reserved when it is pressed', () => {
    render(<SelectionBar selected={locker} onContinue={() => undefined} />);
    const button = screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
  });

  it('never says it is reserving anything', () => {
    render(<SelectionBar selected={locker} onContinue={() => undefined} />);
    expect(screen.queryByText(/reserving/i)).toBeNull();
  });
});
