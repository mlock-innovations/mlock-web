import { useTranslation } from 'react-i18next';
import { buildCabinet } from '@/lib/stations/locker-layout';
import { sizeStyle } from '@/lib/stations/size-style';
import type { Locker } from '@/lib/stations/types';
import { cn } from '@/lib/utils';
import { LockerCell } from './LockerCell';

interface LockerCabinetProps {
  lockers: readonly Locker[];
  selectedId: string | null;
  onTap: (locker: Locker) => void;
}

/** The locker wall: one row per size (phone, small, medium, large from the top), with the floor underneath. */
export function LockerCabinet({ lockers, selectedId, onTap }: LockerCabinetProps) {
  const { t } = useTranslation();
  const rows = buildCabinet(lockers, t);
  return (
    <div className="overflow-hidden rounded-xl border-[3px] border-[#1e293b] bg-slate-900">
      {rows.map((row, index) => {
        const style = sizeStyle(row.size);
        return (
          <div key={row.size} className={cn('flex', index < rows.length - 1 && 'border-b-[3px] border-b-[#1e293b]')}>
            <div
              className="flex w-7 shrink-0 items-center justify-center overflow-hidden py-1"
              style={{ height: style.cellHeight + 2, backgroundColor: style.handleColor }}
            >
              <span className="w-[60px] shrink-0 -rotate-90 text-center text-[8px] font-extrabold uppercase leading-[10px] tracking-[0.5px] text-slate-900">
                {row.label}
              </span>
            </div>
            <div className="flex flex-1 gap-0.5 p-0.5">
              {row.lockers.map((locker) => (
                <LockerCell
                  key={locker.id}
                  locker={locker}
                  selected={locker.id === selectedId}
                  onPress={() => onTap(locker)}
                />
              ))}
            </div>
          </div>
        );
      })}
      <div className="bg-slate-900 py-1.5 text-center text-[9px] font-bold tracking-[3px] text-slate-600" aria-hidden="true">
        {t('lockerPicker.floor')}
      </div>
    </div>
  );
}
