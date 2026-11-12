import { useTranslation } from 'react-i18next';
import { IoCheckmarkCircle, IoPhonePortrait, IoPhonePortraitOutline } from 'react-icons/io5';

/** Whether a phone is going in, shown for information only. It was decided on the previous step. */
export function PhoneRow({ hasPhone }: { hasPhone: boolean }) {
  const { t } = useTranslation();
  const Icon = hasPhone ? IoPhonePortrait : IoPhonePortraitOutline;
  return (
    <section className="border-t border-slate-100 px-5 py-[18px]">
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-blue-50">
          <Icon size={18} color={hasPhone ? '#16a34a' : '#94a3b8'} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-bold text-slate-900">{hasPhone ? t('duration.phoneYes') : t('duration.phoneNo')}</p>
          <p className="mt-px text-xs text-slate-500">{hasPhone ? t('duration.phoneYesSub') : t('duration.phoneNoSub')}</p>
        </div>
        {hasPhone && <IoCheckmarkCircle size={20} color="#16a34a" aria-hidden="true" />}
      </div>
    </section>
  );
}
