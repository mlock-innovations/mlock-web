'use client';

import { IoCloudOfflineOutline } from 'react-icons/io5';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';

interface NoConnectionScreenProps {
  onRetry: () => void;
  isRetrying: boolean;
  title?: string;
  message?: string;
}

// Full-screen blocking state shown when the device has no usable connection, both at start-up and if
// the connection drops mid-session. Same layout as the phone app's NoConnectionScreen.
export function NoConnectionScreen({ onRetry, isRetrying, title, message }: NoConnectionScreenProps) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-white p-6">
      <div className="mb-5 flex size-[88px] items-center justify-center rounded-full border border-slate-200 bg-slate-50">
        <IoCloudOfflineOutline size={40} className="text-slate-400" aria-hidden="true" />
      </div>
      <h1 className="mb-2 text-center text-[20px] font-extrabold text-slate-900">
        {title ?? t('connection.offlineTitle')}
      </h1>
      <p className="mb-6 text-center text-[14px] leading-5 text-slate-500">
        {message ?? t('connection.offlineMessage')}
      </p>
      <PrimaryButton
        onClick={onRetry}
        busy={isRetrying}
        className="min-w-[140px] rounded-[16px] px-8 py-[14px]"
      >
        {t('connection.tryAgain')}
      </PrimaryButton>
    </div>
  );
}
