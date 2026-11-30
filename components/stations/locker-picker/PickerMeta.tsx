import { useTranslation } from 'react-i18next';

/** The "3/12 free" pill and the three-colour legend above the locker wall. */
export function PickerMeta({ available, total }: { available: number; total: number }) {
  const { t } = useTranslation();
  const legend: readonly (readonly [string, string])[] = [
    ['#22c55e', t('lockerPicker.legendFree')],
    ['#ef4444', t('lockerPicker.legendMaintenance')],
    ['#94a3b8', t('lockerPicker.legendNotAvailable')],
  ];
  return (
    <div className="flex items-center justify-between gap-2 px-5 pb-3">
      <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-green-300 bg-green-50 px-2.5 py-[5px] text-xs font-bold text-green-600">
        <span className="size-[7px] rounded-full bg-green-500" />
        {t('lockerPicker.free', { available, total })}
      </span>
      <ul className="flex flex-wrap justify-end gap-x-2.5 gap-y-1">
        {legend.map(([color, label]) => (
          <li key={label} className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
