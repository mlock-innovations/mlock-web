import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@/lib/i18n';
import { DuesHero } from '@/components/dues-screen/DuesHero';

afterEach(cleanup);

describe('DuesHero', () => {
  it('says everything is clear, and that booking is open, when nothing is owed', () => {
    render(<DuesHero hasPending={false} pendingTotalPaise={0} />);
    expect(screen.getByText("You're all clear")).toBeTruthy();
    expect(screen.getByText('No outstanding charges. You can book a locker anytime.')).toBeTruthy();
    expect(screen.queryByText('Total to pay')).toBeNull();
  });

  it('shows the total owed and says booking is blocked until it is paid', () => {
    render(<DuesHero hasPending pendingTotalPaise={5000} />);
    expect(screen.getByText('Total to pay')).toBeTruthy();
    expect(screen.getByText('₹50')).toBeTruthy();
    expect(screen.getByText("You can't book a new locker until these are paid.")).toBeTruthy();
    expect(screen.queryByText("You're all clear")).toBeNull();
  });

  it('never rounds an amount that has paise', () => {
    render(<DuesHero hasPending pendingTotalPaise={2050} />);
    expect(screen.getByText('₹20.50')).toBeTruthy();
  });
});
