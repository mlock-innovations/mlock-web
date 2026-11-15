'use client';

import { useEffect } from 'react';
import { IoCheckmark, IoSyncOutline, IoTimeOutline } from 'react-icons/io5';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { ModalCard, ModalDescription, ModalTitle } from '@/components/dialogs/ModalCard';
import { formatPaise } from '@/lib/money';

export type PaymentVerifyStatus = 'verifying' | 'success' | 'error';

interface PaymentVerifyingDialogProps {
  visible: boolean;
  status: PaymentVerifyStatus;
  amountPaise: number;
  errorMessage?: string;
  onDismiss: () => void;
}

const AUTO_DISMISS_SUCCESS_MS = 1800;
const ICON_RING = 'mb-5 flex size-16 items-center justify-center rounded-full';

// Shown while a wallet top-up is being confirmed. While confirming and for the success moment the person
// cannot dismiss it; only the "still processing" state has a button (and Escape).
export function PaymentVerifyingDialog({
  visible,
  status,
  amountPaise,
  errorMessage,
  onDismiss,
}: PaymentVerifyingDialogProps) {
  const { t } = useTranslation();
  const amount = formatPaise(amountPaise);

  // After a short beat the success message goes away on its own, so the confirmation is seen first.
  useEffect(() => {
    if (!visible || status !== 'success') return undefined;
    const timer = setTimeout(onDismiss, AUTO_DISMISS_SUCCESS_MS);
    return () => clearTimeout(timer);
  }, [visible, status, onDismiss]);

  return (
    <ModalCard
      open={visible}
      onOpenChange={(open) => {
        if (!open && status === 'error') onDismiss();
      }}
      closeOnEscape={status === 'error'}
      hasDescription
      className="flex flex-col items-center border border-slate-200 px-6 py-8"
      overlayClassName="bg-slate-900/55"
    >
      {status === 'verifying' && (
        <>
          <div
            className={`${ICON_RING} animate-[spin_900ms_linear_infinite] bg-green-50 motion-reduce:animate-none`}
          >
            <IoSyncOutline size={30} className="text-green-600" aria-hidden="true" />
          </div>
          <ModalTitle className="tracking-normal">{t('paymentVerifying.verifyingTitle')}</ModalTitle>
          <ModalDescription className="mb-0 text-[13px] leading-[19px]">
            {t('paymentVerifying.verifyingMessage', { amount })}
          </ModalDescription>
        </>
      )}

      {status === 'success' && (
        <>
          <div className={`${ICON_RING} animate-in bg-green-50 duration-300 zoom-in-50`}>
            <IoCheckmark size={32} className="text-green-600" aria-hidden="true" />
          </div>
          <ModalTitle className="tracking-normal">{t('paymentVerifying.successTitle')}</ModalTitle>
          <ModalDescription className="mb-0 text-[13px] leading-[19px]">
            {t('paymentVerifying.successMessage', { amount })}
          </ModalDescription>
        </>
      )}

      {status === 'error' && (
        <>
          <div className={`${ICON_RING} bg-amber-50`}>
            <IoTimeOutline size={30} className="text-amber-600" aria-hidden="true" />
          </div>
          <ModalTitle className="tracking-normal">{t('paymentVerifying.pendingTitle')}</ModalTitle>
          <ModalDescription className="mb-0 text-[13px] leading-[19px]">
            {errorMessage ?? t('paymentVerifying.pendingMessage')}
          </ModalDescription>
          <PrimaryButton onClick={onDismiss} className="mt-5 rounded-[12px] px-8 py-3 text-[14px]">
            {t('common.ok')}
          </PrimaryButton>
        </>
      )}
    </ModalCard>
  );
}
