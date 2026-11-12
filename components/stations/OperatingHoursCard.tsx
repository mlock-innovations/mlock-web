import { useTranslation } from 'react-i18next';
import { dayHoursLabel } from '@/lib/stations/day-hours-label';
import type { DayRow } from '@/lib/stations/weekly-hours';
import { cn } from '@/lib/utils';

/** The seven days with their opening hours. Today is highlighted and carries an Open or Closed tag. */
export function OperatingHoursCard({ rows, isOpen }: { rows: readonly DayRow[]; isOpen: boolean }) {
  const { t } = useTranslation();
  return (
    <section className="px-5 py-5">
      <h2 className="mb-3.5 text-base font-bold text-slate-900">{t('station.operatingHours')}</h2>
      <ul className="flex flex-col gap-0.5">
        {rows.map((row) => {
          const label = dayHoursLabel(row.hours);
          return (
            <li
              key={row.day}
              className={cn(
                'flex items-center rounded-[10px] px-3 py-2.5',
                row.isToday && 'border border-slate-200 bg-white',
              )}
            >
              <span className={cn('w-9 text-[13px] font-semibold text-slate-500', row.isToday && 'font-bold text-slate-900')}>
                {row.short}
              </span>
              <span className={cn('flex-1 text-[13px] text-slate-400', row.isToday && 'font-semibold text-slate-900')}>
                {label.kind === 'closed' ? t('station.closed') : label.kind === 'all-day' ? t('station.allDay') : label.text}
              </span>
              {row.isToday && (
                <span
                  className={cn(
                    'rounded-[10px] px-2 py-[3px] text-[11px] font-bold',
                    isOpen ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600',
                  )}
                >
                  {isOpen ? t('station.open') : t('station.closed')}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
