import { useTranslation } from 'react-i18next';
import { IoCheckmark } from 'react-icons/io5';
import { lockerCellView } from '@/lib/stations/locker-layout';
import { sizeStyle } from '@/lib/stations/size-style';
import type { Locker } from '@/lib/stations/types';
import { cn } from '@/lib/utils';

const BADGE_COLORS = {
  free: 'bg-green-50 text-green-600',
  unavailable: 'bg-slate-100 text-slate-500',
  maintenance: 'bg-red-50 text-red-600',
} as const;

interface LockerCellProps {
  locker: Locker;
  selected: boolean;
  onPress: () => void;
}

/** One locker door. Free ones can be tapped; the rest are dimmed. It never says who is using a locker. */
export function LockerCell({ locker, selected, onPress }: LockerCellProps) {
  const { t } = useTranslation();
  const view = lockerCellView(locker, t);
  const style = sizeStyle(locker.size);
  const dimmed = !view.selectable;
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={!view.selectable}
      aria-pressed={view.selectable ? selected : undefined}
      aria-label={`${locker.lockerNumber}, ${view.label}`}
      className={cn(
        'relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg',
        view.selectable ? 'cursor-pointer' : 'cursor-not-allowed opacity-65',
      )}
      style={{ height: style.cellHeight, backgroundColor: selected ? '#0f172a' : style.bg }}
    >
      <span
        className="relative m-px flex min-h-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[7px] border border-white/20 px-1 py-1"
        style={{ backgroundColor: selected ? '#1e293b' : style.doorBg }}
      >
        <span
          className="mb-0.5 h-[5px] w-5 shrink-0 rounded-[3px]"
          style={{ backgroundColor: selected ? '#22c55e' : style.handleColor }}
        />
        <span
          className={cn(
            'text-[15px] font-black leading-none tracking-[-0.5px]',
            selected ? 'text-white' : dimmed ? 'text-slate-400' : 'text-slate-900',
          )}
        >
          {locker.lockerNumber}
        </span>
        <span
          className={cn(
            'mt-0.5 whitespace-nowrap rounded-md px-1 py-0.5 text-[8px] font-extrabold leading-none',
            selected ? 'bg-green-500/20 text-green-500' : BADGE_COLORS[view.tone],
          )}
        >
          {view.label}
        </span>
        {selected && (
          <span className="absolute right-1 top-1 flex size-3.5 items-center justify-center rounded-full bg-green-500">
            <IoCheckmark size={10} color="#ffffff" aria-hidden="true" />
          </span>
        )}
        {view.showCross && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/10 text-xl font-black text-slate-400 opacity-50">
            ✕
          </span>
        )}
      </span>
      <span className="h-[3px] opacity-40" style={{ backgroundColor: style.handleColor }} />
    </button>
  );
}
