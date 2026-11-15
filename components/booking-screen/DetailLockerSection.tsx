import { useTranslation } from 'react-i18next';
import { dimensionsText, lockerPosition } from '@/lib/bookings/detail-facts';
import type { LockerSpecs } from '@/lib/bookings/parse-locker-specs';
import { FlatSection } from '@/components/flat/FlatSection';

function Cell({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="w-1/2 py-2.5 pr-3">
      <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.4px] text-slate-400">{label}</p>
      <p className="text-[13.5px] font-bold" style={{ color: color ?? '#0f172a' }}>
        {value}
      </p>
    </div>
  );
}

/** The booked locker's facts. A fact the server did not send is shown as a dash, never as a made-up number. */
export function DetailLockerSection({ specs }: { specs: LockerSpecs }) {
  const { t } = useTranslation();
  const position = lockerPosition(specs);
  const dash = '—';
  return (
    <FlatSection title={t('bookings.locker')}>
      <div className="flex flex-wrap">
        <Cell label={t('bookings.detail.lockerNo')} value={specs.lockerNumber !== '' ? specs.lockerNumber : dash} />
        <Cell label={t('bookings.size')} value={specs.displayName !== '' ? specs.displayName : dash} />
        <Cell label={t('bookings.detail.dimensions')} value={dimensionsText(specs) ?? dash} />
        <Cell label={t('bookings.detail.maxWeight')} value={specs.maxWeightKg === null ? dash : t('bookings.detail.weightValue', { kg: specs.maxWeightKg })} />
        <Cell label={t('bookings.detail.position')} value={position === null ? dash : t('bookings.detail.positionValue', { row: position.row, column: position.column })} />
        <Cell label={t('bookings.detail.lockerState')} value={specs.status !== '' ? specs.status : dash} color={specs.status === 'available' ? '#16a34a' : '#64748b'} />
      </div>
    </FlatSection>
  );
}
