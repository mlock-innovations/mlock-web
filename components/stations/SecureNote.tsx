import { useTranslation } from 'react-i18next';
import { IoShieldCheckmarkOutline } from 'react-icons/io5';

/** The reassurance box at the bottom of the page. */
export function SecureNote() {
  const { t } = useTranslation();
  return (
    <section className="px-5 py-5">
      <div className="flex items-start gap-3 rounded-2xl border border-[#bbf7d0] bg-green-50 p-4">
        <IoShieldCheckmarkOutline size={20} color="#16a34a" className="shrink-0" aria-hidden="true" />
        <div className="flex-1">
          <p className="mb-1 text-sm font-bold text-slate-900">{t('station.secureTitle')}</p>
          <p className="text-[13px] leading-[19px] text-slate-600">{t('station.secureText')}</p>
        </div>
      </div>
    </section>
  );
}
