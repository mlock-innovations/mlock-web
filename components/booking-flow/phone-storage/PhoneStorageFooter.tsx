import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface PhoneStorageFooterProps {
  yesDisabled: boolean;
  /** True when the PIN status could not be checked, so "Yes" cannot go ahead and a Retry is offered. */
  pinProblem: boolean;
  onYes: () => void;
  onNo: () => void;
  onRetryPin: () => void;
}

const SAFE_BOTTOM = 'pb-[calc(max(env(safe-area-inset-bottom),12px)+12px)]';

/** The two choices pinned to the bottom of the page. "No" always works; "Yes" waits for the wallet and PIN checks. */
export function PhoneStorageFooter({ yesDisabled, pinProblem, onYes, onNo, onRetryPin }: PhoneStorageFooterProps) {
  const { t } = useTranslation();
  return (
    <footer className={cn('sticky bottom-0 mt-auto flex flex-col gap-1 border-t border-slate-100 bg-white px-5 pt-3', SAFE_BOTTOM)}>
      {pinProblem && (
        <p className="flex items-center justify-center gap-2 pb-1 text-xs font-semibold text-red-600" role="alert">
          {t('phoneStorage.pinUnavailable')}
          <button type="button" onClick={onRetryPin} className="cursor-pointer font-bold underline">
            {t('common.retry')}
          </button>
        </p>
      )}
      <button
        type="button"
        onClick={onYes}
        disabled={yesDisabled}
        className={cn(
          'flex items-center justify-center rounded-xl py-3.5 text-[14.5px] font-bold text-white',
          yesDisabled ? 'cursor-not-allowed bg-slate-400' : 'cursor-pointer bg-slate-900',
        )}
      >
        {t('phoneStorage.yes')}
      </button>
      <button type="button" onClick={onNo} className="cursor-pointer py-2.5 text-[13.5px] font-semibold text-slate-500">
        {t('phoneStorage.no')}
      </button>
    </footer>
  );
}
