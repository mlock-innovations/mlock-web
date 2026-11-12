import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@/lib/i18n';
import { ActiveBookingBanner } from '@/components/booking/ActiveBookingBanner';

afterEach(cleanup);

describe('ActiveBookingBanner', () => {
  it('shows the booking reference, the label and the time left', () => {
    render(<ActiveBookingBanner reference="INV-100" remainingSeconds={3600} />);
    expect(screen.getByText('INV-100')).toBeTruthy();
    expect(screen.getByText('Active locker')).toBeTruthy();
    expect(screen.getByText('01:00:00')).toBeTruthy();
  });

  it.each([
    [3601, 'bg-green-600', 'false'],
    [1800, 'bg-amber-600', 'false'],
    [600, 'bg-red-600', 'true'],
  ])('with %s seconds left the timer is %s and the pulse is %s', (seconds, chipClass, pulse) => {
    const { container } = render(<ActiveBookingBanner reference="INV-100" remainingSeconds={seconds} />);
    const chip = container.querySelector(`.${chipClass}`);
    expect(chip).toBeTruthy();
    expect(container.querySelector('[data-pulse]')?.getAttribute('data-pulse')).toBe(pulse);
  });

  it('says it is overtime and counts up with a plus sign after the booking ends', () => {
    render(<ActiveBookingBanner reference="INV-100" remainingSeconds={-75} />);
    expect(screen.getByText('Overtime — check out now')).toBeTruthy();
    expect(screen.getByText('+00:01:15')).toBeTruthy();
    expect(screen.queryByText('Active locker')).toBeNull();
  });

  it('is a link to the bookings page unless told otherwise', () => {
    const { rerender } = render(<ActiveBookingBanner reference="INV-100" remainingSeconds={3600} />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/bookings');
    rerender(<ActiveBookingBanner reference="INV-100" remainingSeconds={3600} href="/bookings/b1" />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/bookings/b1');
  });
});
