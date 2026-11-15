'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ConfirmedScreen } from '@/components/booking-screen/ConfirmedScreen';

function ConfirmedContent() {
  const bookingId = useSearchParams().get('bookingId') ?? '';
  return <ConfirmedScreen bookingId={bookingId} />;
}

export default function BookingConfirmedPage() {
  return (
    <Suspense fallback={<div className="min-h-0 flex-1 bg-white" />}>
      <ConfirmedContent />
    </Suspense>
  );
}
