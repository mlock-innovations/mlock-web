import { useTranslation } from 'react-i18next';
import { IoCheckmarkCircle } from 'react-icons/io5';
import { formatPaise } from '@/lib/money-flow/format-paise';

interface ReceiptSectionProps {
  lockerChargePaise: number;
  /** Overtime that was really paid; 0 hides the line. */
  overtimePaise: number;
  totalPaise: number;
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <span className="text-[13px] font-medium text-slate-500">{label}</span>
      <span className="text-[13px] font-semibold text-slate-900">{value}</span>
    </div>
  );
}

/** The receipt: locker charge, overtime if it was paid, and the total. Real numbers only, never an estimate. */
export function ReceiptSection({ lockerChargePaise, overtimePaise, totalPaise }: ReceiptSectionProps) {
  const { t } = useTranslation();
  return (
    <section className="bg-white px-5 py-4">
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="text-[15px] font-bold text-slate-900">{t('bookings.receipt')}</h2>
        <span className="flex items-center gap-1 rounded-xl bg-green-50 px-2.5 py-1 text-[11.5px] font-bold text-green-700">
          <IoCheckmarkCircle size={13} color="#16a34a" aria-hidden="true" />
          {t('bookings.paid')}
        </span>
      </div>
      <Line label={t('bookings.lockerCharge')} value={formatPaise(lockerChargePaise)} />
      {overtimePaise > 0 && <Line label={t('bookings.overtimeCharge')} value={formatPaise(overtimePaise)} />}
      <div className="mb-3 mt-1 h-px bg-slate-200" aria-hidden="true" />
      <div className="flex items-center justify-between">
        <span className="text-[13.5px] font-bold text-slate-900">{t('bookings.totalPaid')}</span>
        <span className="text-base font-bold text-green-600">{formatPaise(totalPaise)}</span>
      </div>
    </section>
  );
}
