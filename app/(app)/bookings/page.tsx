import { BookingsScreen } from '@/components/booking-screen/BookingsScreen';

/** The Bookings tab: the active booking over a map, or the past bookings when there is none. */
export default function BookingsPage() {
  return <BookingsScreen bookHref="/dashboard" />;
}
