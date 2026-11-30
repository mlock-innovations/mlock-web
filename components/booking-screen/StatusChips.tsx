import { useTranslation } from 'react-i18next';
import { IoCardOutline, IoLockClosed, IoLockOpen, IoPhonePortraitOutline, IoWalletOutline } from 'react-icons/io5';

interface StatusChipsProps {
  doorOpen: boolean;
  method: 'wallet' | 'razorpay';
  phoneStored: boolean;
}

const CHIP = 'inline-flex items-center gap-[5px] rounded-full border px-2.5 py-1.5 text-[11.5px] font-bold';
const CALM = `${CHIP} border-slate-200 bg-slate-50 text-slate-600`;

/** Small pills under the countdown: is the door open, how it was paid, and whether a phone is inside. */
export function StatusChips({ doorOpen, method, phoneStored }: StatusChipsProps) {
  const { t } = useTranslation();
  const MethodIcon = method === 'wallet' ? IoWalletOutline : IoCardOutline;
  return (
    <div className="my-3 flex flex-wrap items-center justify-center gap-2">
      {doorOpen ? (
        <span className={`${CHIP} border-amber-200 bg-amber-50 text-amber-800`}>
          <IoLockOpen size={12} color="#d97706" aria-hidden="true" />
          {t('bookings.doorOpenChip')}
        </span>
      ) : (
        <span className={CALM}>
          <IoLockClosed size={12} color="#475569" aria-hidden="true" />
          {t('bookings.doorClosedChip')}
        </span>
      )}
      <span className={CALM}>
        <MethodIcon size={12} color="#475569" aria-hidden="true" />
        {t(method === 'wallet' ? 'bookings.paidViaWallet' : 'bookings.paidViaRazorpay')}
      </span>
      {phoneStored && (
        <span className={CALM}>
          <IoPhonePortraitOutline size={12} color="#475569" aria-hidden="true" />
          {t('bookings.phoneInside')}
        </span>
      )}
    </div>
  );
}
