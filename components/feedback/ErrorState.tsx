'use client';

import { IoAlertCircleOutline, IoCloudOfflineOutline, IoRefresh } from 'react-icons/io5';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { Spinner } from '@/components/feedback/Spinner';
import { ApiError } from '@/lib/api-error';

interface ErrorStateProps {
  error: unknown;
  onRetry: () => void;
  isRetrying?: boolean;
  /** A one-line version for a panel inside a screen that otherwise works. */
  compact?: boolean;
}

// Shown when a screen's main data could not be loaded. Without it a failed request would look like
// "there is nothing here" (an empty map, an empty wallet) with no message and no way to try again.
export function ErrorState({ error, onRetry, isRetrying = false, compact = false }: ErrorStateProps) {
  const { t } = useTranslation();

  // Only text the app itself wrote is shown. An ApiError's message is written for people (see
  // lib/errors.ts); anything else may carry browser or library internals, so it is replaced.
  const isNetwork = error instanceof ApiError && error.isNetwork;
  const message = error instanceof ApiError ? error.message : t('errorState.genericMessage');
  const Icon = isNetwork ? IoCloudOfflineOutline : IoAlertCircleOutline;

  if (compact) {
    return (
      <div
        role="alert"
        className="flex items-center gap-[10px] rounded-[14px] border border-amber-300 bg-amber-50 px-[14px] py-3"
      >
        <Icon size={18} className="shrink-0 text-amber-600" aria-hidden="true" />
        <p className="line-clamp-2 flex-1 text-[13px] leading-[18px] font-semibold text-amber-700">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          aria-label={t('errorState.retry')}
          className="cursor-pointer text-[13px] font-extrabold text-amber-700 disabled:cursor-not-allowed"
        >
          {isRetrying ? <Spinner className="size-4" /> : t('errorState.retry')}
        </button>
      </div>
    );
  }

  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center bg-white px-8 py-12">
      <div className="mb-5 flex size-[72px] items-center justify-center rounded-full border-[1.5px] border-amber-300 bg-amber-50">
        <Icon size={34} className="text-amber-600" aria-hidden="true" />
      </div>
      <h2 className="mb-2 text-center text-[19px] font-extrabold tracking-[-0.3px] text-slate-900">
        {isNetwork ? t('errorState.offlineTitle') : t('errorState.genericTitle')}
      </h2>
      <p className="mb-6 text-center text-[14px] leading-[21px] text-slate-500">{message}</p>
      <PrimaryButton
        onClick={onRetry}
        busy={isRetrying}
        className="min-w-[150px] px-[26px] py-[13px] disabled:bg-slate-400 disabled:opacity-100"
      >
        <IoRefresh size={16} aria-hidden="true" />
        {t('errorState.tryAgain')}
      </PrimaryButton>
    </div>
  );
}
