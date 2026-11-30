import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { FlowHeader } from '../FlowHeader';

interface PaymentStateMessageProps {
  icon: IconType;
  iconColor: string;
  text: string;
  onBack: () => void;
}

/** A message in the middle of the payment page, under the usual header so the back button is always there. */
export function PaymentStateMessage({ icon: Icon, iconColor, text, onBack }: PaymentStateMessageProps) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">
        <FlowHeader title={t('payment.title')} onBack={onBack} />
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
          <Icon size={36} color={iconColor} aria-hidden="true" />
          <p className="text-[15px] font-medium text-slate-600" role="alert">
            {text}
          </p>
          <button type="button" onClick={onBack} className="cursor-pointer text-sm font-semibold text-blue-600">
            {t('payment.goBack')}
          </button>
        </div>
      </div>
    </div>
  );
}
