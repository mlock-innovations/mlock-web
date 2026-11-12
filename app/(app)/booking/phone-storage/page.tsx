'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { IoAlertCircleOutline, IoLockClosed } from 'react-icons/io5';
import { FlowHeader } from '@/components/booking-flow/FlowHeader';
import { PhoneStorageFooter } from '@/components/booking-flow/phone-storage/PhoneStorageFooter';
import { PhoneStorageHero } from '@/components/booking-flow/phone-storage/PhoneStorageHero';
import { PhoneStorageNotes } from '@/components/booking-flow/phone-storage/PhoneStorageNotes';
import { WalletBandView } from '@/components/booking-flow/phone-storage/WalletBandView';
import { StationPageMessage } from '@/components/stations/StationPageMessage';
import { durationHref, pinSetupHref } from '@/lib/booking-flow/routes';
import { lockerSummary, readSelection } from '@/lib/booking-flow/selection';
import { phoneBalanceState } from '@/lib/money-flow/phone-storage/eligibility';
import { noPhoneStep, yesPhoneStep } from '@/lib/money-flow/phone-storage/next-step';
import type { PhoneStorageStep } from '@/lib/money-flow/phone-storage/next-step';
import { usePinStatus } from '@/lib/money-flow/phone-storage/use-pin-status';
import { walletBand } from '@/lib/money-flow/phone-storage/wallet-band';
import { useWalletBalance } from '@/lib/money-flow/wallet/use-wallet-balance';
import { settledData } from '@/lib/settled-data';

function PhoneStorageContent() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useSearchParams();
  const selection = readSelection((key) => params.get(key));
  const wallet = useWalletBalance();
  const pin = usePinStatus();

  if (selection === null) {
    return (
      <StationPageMessage
        icon={IoAlertCircleOutline}
        iconColor="#94a3b8"
        text={t('phoneStorage.invalidLink')}
        retryLabel={t('common.back')}
        onRetry={() => router.back()}
      />
    );
  }

  // Only a settled answer counts. While either answer is being fetched again, or if the attempt failed, it is
  // "not known", which keeps "Yes" switched off instead of acting on an old balance or PIN status.
  const balance = phoneBalanceState(settledData(wallet)?.balancePaise ?? null);
  const pinStatus = settledData(pin);
  const band = walletBand(wallet.isFetching, balance);

  const goTo = (step: PhoneStorageStep): void => {
    if (step.kind === 'duration') router.push(durationHref(selection, step.hasPhone));
    else if (step.kind === 'pin-setup') router.push(pinSetupHref(step.mode, selection));
  };

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">
        <FlowHeader title={t('phoneStorage.title')} onBack={() => router.back()} />
        <PhoneStorageHero lockerLine={lockerSummary(selection, t)} />
        <PhoneStorageNotes />
        <WalletBandView
          band={band}
          onRetry={() => {
            void wallet.refetch();
          }}
          onAddMoney={() => router.push('/wallet')}
        />
        <PhoneStorageFooter
          yesDisabled={balance.kind !== 'enough' || pinStatus === null}
          pinProblem={pin.isError && !pin.isFetching}
          onYes={() => goTo(yesPhoneStep(balance, pinStatus))}
          onNo={() => goTo(noPhoneStep())}
          onRetryPin={() => {
            void pin.refetch();
          }}
        />
      </div>
    </div>
  );
}

function PhoneStorageLoading() {
  const { t } = useTranslation();
  return <StationPageMessage icon={IoLockClosed} iconColor="#22c55e" text={t('common.loading')} />;
}

export default function PhoneStoragePage() {
  return (
    <Suspense fallback={<PhoneStorageLoading />}>
      <PhoneStorageContent />
    </Suspense>
  );
}
