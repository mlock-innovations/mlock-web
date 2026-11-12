import { useTranslation } from 'react-i18next';
import { IoPhonePortrait } from 'react-icons/io5';

/** The question at the top of the page, with the chosen locker underneath. */
export function PhoneStorageHero({ lockerLine }: { lockerLine: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3 bg-slate-50 px-5 py-[18px]">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-[#dbeafe]">
        <IoPhonePortrait size={22} color="#2563eb" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[15.5px] font-bold text-slate-900">{t('phoneStorage.heroTitle')}</h2>
        <p className="mt-0.5 truncate text-xs text-slate-400">{lockerLine}</p>
      </div>
    </div>
  );
}
