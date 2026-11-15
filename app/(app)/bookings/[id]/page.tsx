'use client';

import { useParams } from 'next/navigation';
import { BookingDetailScreen } from '@/components/booking-screen/BookingDetailScreen';

/** One past booking in full. */
export default function BookingDetailPage() {
  const params = useParams<{ id: string }>();
  return <BookingDetailScreen bookingId={typeof params?.id === 'string' ? params.id : ''} />;
}
