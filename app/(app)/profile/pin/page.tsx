'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PinSetupScreen } from '@/components/pin-screen/PinSetupScreen';
import { readPinMode } from '@/lib/pin/pin-rules';

function ProfilePinGate() {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <PinSetupScreen
      mode={readPinMode(params.get('mode'))}
      onBack={() => router.push('/profile')}
      onDone={() => router.replace('/profile')}
    />
  );
}

export default function ProfilePinPage() {
  return (
    <Suspense fallback={<div className="min-h-full flex-1 bg-white" />}>
      <ProfilePinGate />
    </Suspense>
  );
}
