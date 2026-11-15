'use client';

import { ActiveBookingBanner } from '@/components/booking/ActiveBookingBanner';
import { useActiveBooking } from '@/lib/use-active-booking';

// Shows the running-booking bar on the phone layout. It is only mounted on pages that may show the
// banner, so the booking is not even requested on the booking-flow pages.
export function PhoneActiveBanner() {
  const { booking, remainingSeconds } = useActiveBooking();
  if (!booking || remainingSeconds === null) return null;

  return (
    <div className="shrink-0 md:hidden">
      <ActiveBookingBanner reference={booking.reference} remainingSeconds={remainingSeconds} />
    </div>
  );
}
