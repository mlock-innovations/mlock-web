import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/lib/i18n';
import { StatChips } from '@/components/profile/StatChips';
import type { StatValue } from '@/lib/profile/stat-value';

const READY_WALLET: StatValue = { kind: 'ready', text: '₹128.82' };
const READY_BOOKINGS: StatValue = { kind: 'ready', text: '41' };

describe('StatChips', () => {
  it('shows the Wallet and Bookings names', () => {
    render(<StatChips wallet={READY_WALLET} bookings={READY_BOOKINGS} />);
    expect(screen.getByText('Wallet')).toBeTruthy();
    expect(screen.getByText('Bookings')).toBeTruthy();
  });

  it('shows both values when they are ready', () => {
    render(<StatChips wallet={READY_WALLET} bookings={READY_BOOKINGS} />);
    expect(screen.getByText('₹128.82')).toBeTruthy();
    expect(screen.getByText('41')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows zero as a number, not a dash', () => {
    render(<StatChips wallet={{ kind: 'ready', text: '₹0' }} bookings={{ kind: 'ready', text: '0' }} />);
    expect(screen.getByText('₹0')).toBeTruthy();
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.queryByText('—')).toBeNull();
  });

  it('shows a dash for a value that could not be loaded, and leaves the other chip alone', () => {
    render(<StatChips wallet={{ kind: 'failed' }} bookings={READY_BOOKINGS} />);
    expect(screen.getAllByText('—')).toHaveLength(1);
    expect(screen.getByText('41')).toBeTruthy();
    expect(screen.queryByText('₹0')).toBeNull();
  });

  it('shows a spinner for a value that is still loading, and leaves the other chip alone', () => {
    render(<StatChips wallet={READY_WALLET} bookings={{ kind: 'loading' }} />);
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByText('₹128.82')).toBeTruthy();
    expect(screen.queryByText('—')).toBeNull();
  });

  it('can show both chips loading at once', () => {
    render(<StatChips wallet={{ kind: 'loading' }} bookings={{ kind: 'loading' }} />);
    expect(screen.getAllByRole('status')).toHaveLength(2);
  });
});
