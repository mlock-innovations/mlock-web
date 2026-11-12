import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IoChevronDown, IoChevronUp, IoInformationCircleOutline } from 'react-icons/io5';
import { sizeDetails } from '@/lib/stations/locker-layout';
import { sizeStyle } from '@/lib/stations/size-style';
import type { Locker } from '@/lib/stations/types';

/** "Know more about locker sizes": a button that shows the size and weight limit of each size at this station. */
export function SizeDetailsList({ lockers }: { lockers: readonly Locker[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const details = sizeDetails(lockers, t);
  const Chevron = open ? IoChevronUp : IoChevronDown;
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-1.5 px-1 py-3 text-left"
      >
        <IoInformationCircleOutline size={15} color="#64748b" aria-hidden="true" />
        <span className="flex-1 text-[13px] font-medium text-slate-500">
          {open ? t('lockerPicker.hideSizes') : t('lockerPicker.knowMore')}
        </span>
        <Chevron size={13} color="#94a3b8" aria-hidden="true" />
      </button>
      {open && (
        <ul className="flex flex-col gap-2 pb-2">
          {details.map((detail) => (
            <li
              key={detail.size}
              className="rounded-lg border-l-[3px] bg-slate-50 py-1.5 pl-3"
              style={{ borderLeftColor: sizeStyle(detail.size).handleColor }}
            >
              <p className="mb-0.5 text-[13px] font-bold text-slate-900">{detail.label}</p>
              {detail.dimensions !== null && <p className="text-xs text-slate-500">{detail.dimensions}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
