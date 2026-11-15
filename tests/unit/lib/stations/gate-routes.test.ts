import { describe, expect, it } from 'vitest';
import { gateActionHref } from '@/lib/stations/gate-routes';

describe('gateActionHref', () => {
  it('sends View Booking to the bookings page', () => {
    expect(gateActionHref('view-booking')).toBe('/bookings');
  });
  it('sends View Charges to the outstanding charges page', () => {
    expect(gateActionHref('view-charges')).toBe('/outstanding-charges');
  });
});
