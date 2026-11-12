import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { FlowHeader } from '../FlowHeader';

interface DurationStateMessageProps {
  icon: IconType;
  iconColor: string;
  text: string;
  /** True for a plain "loading" message, which gets no Retry or Go back. */
  loading?: boolean;
  onRetry?: () => void;
  onBack: () => void;
}

/** A message in the middle of the page, under the usual header so the back button is always there. */
export function DurationStateMessage({ icon: Icon, iconColor, text, loading = false, onRetry, onBack }: DurationStateMessageProps) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">
        <FlowHeader title={t('stationDetail.proceedToDuration')} onBack={onBack} />
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
          <Icon size={36} color={iconColor} aria-hidden="true" />
          <p className="text-[15px] font-medium text-slate-600" role={loading ? 'status' : 'alert'}>
            {text}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="cursor-pointer rounded-xl bg-slate-900 px-6 py-3 text-[15px] font-bold text-white"
            >
              {t('common.retry')}
            </button>
          )}
          {!loading && (
            <button type="button" onClick={onBack} className="cursor-pointer text-sm font-semibold text-blue-600">
              {t('duration.goBack')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
