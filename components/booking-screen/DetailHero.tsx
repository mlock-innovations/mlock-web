import { IoCheckmarkCircle, IoCloseCircle, IoEllipse, IoRadioButtonOn, IoTime, IoWarning } from 'react-icons/io5';
import type { IconType } from 'react-icons';
import type { StatusIcon, StatusLook } from '@/lib/bookings/detail-facts';

const ICONS: Record<StatusIcon, IconType> = {
  'check-circle': IoCheckmarkCircle,
  'x-circle': IoCloseCircle,
  clock: IoTime,
  radio: IoRadioButtonOn,
  warning: IoWarning,
  dot: IoEllipse,
};

interface DetailHeroProps {
  look: StatusLook;
  /** The status in words, already in the person's language. */
  label: string;
  /** The invoice number, or a short booking reference when nothing was paid. */
  reference: string;
  /** The day the booking was made, or null when it is not known. */
  dateText: string | null;
}

/** The coloured block at the top of the detail page: what became of this booking. */
export function DetailHero({ look, label, reference, dateText }: DetailHeroProps) {
  const Icon = ICONS[look.icon];
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-[22px]" style={{ backgroundColor: look.bg }}>
      <span className="mb-1 flex size-[60px] items-center justify-center rounded-full" style={{ backgroundColor: `${look.color}22` }}>
        <Icon size={30} color={look.color} aria-hidden="true" />
      </span>
      <p className="text-lg font-bold tracking-[-0.5px]" style={{ color: look.color }}>
        {label}
      </p>
      <p className="text-[13px] font-semibold tracking-[0.5px] text-slate-500">{reference}</p>
      {dateText !== null && <p className="mt-0.5 text-xs text-slate-400">{dateText}</p>}
    </div>
  );
}
