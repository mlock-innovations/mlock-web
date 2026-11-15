'use client';

import { useTranslation } from 'react-i18next';

/** Shown after a card payment went through, while the server finishes the checkout. Blocks taps so nothing is paid twice. */
export function CompletingOverlay() {
  const { t } = useTranslation();
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60" role="alertdialog" aria-modal="true" aria-live="polite">
      <div className="flex w-[260px] flex-col items-center gap-4 rounded-[20px] bg-white p-8 text-center">
        <span className="size-9 animate-spin rounded-full border-[3px] border-slate-200 border-t-slate-900" aria-hidden="true" />
        <p className="text-base font-extrabold text-slate-900">{t('bookings.completingTitle')}</p>
        <p className="text-[13px] leading-5 text-slate-500">{t('bookings.completingSub')}</p>
      </div>
    </div>
  );
}
