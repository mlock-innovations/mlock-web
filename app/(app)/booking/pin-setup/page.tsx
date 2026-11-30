'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { IoAlertCircleOutline } from 'react-icons/io5';
import { DurationStateMessage } from '@/components/booking-flow/duration/DurationStateMessage';
import { PinSetupScreen } from '@/components/pin-screen/PinSetupScreen';
import { durationHref } from '@/lib/booking-flow/routes';
import { readSelection } from '@/lib/booking-flow/selection';
import { readPinMode } from '@/lib/pin/pin-rules';

function PinSetupGate() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useSearchParams();
  const selection = readSelection((key) => params.get(key));
  const goBack = (): void => router.back();

  if (selection === null) {
    return <DurationStateMessage icon={IoAlertCircleOutline} iconColor="#94a3b8" text={t('pin.invalidLink')} onBack={goBack} />;
  }

  // After the PIN is saved the person carries on to choosing how long, with a phone in the locker. `replace`
  // keeps this finished page out of the history, so Back from the next page does not return to it.
  return (
    <PinSetupScreen
      mode={readPinMode(params.get('mode'))}
      onBack={goBack}
      onDone={() => router.replace(durationHref(selection, true))}
    />
  );
}

export default function BookingPinSetupPage() {
  return (
    <Suspense fallback={<div className="min-h-full flex-1 bg-white" />}>
      <PinSetupGate />
    </Suspense>
  );
}
