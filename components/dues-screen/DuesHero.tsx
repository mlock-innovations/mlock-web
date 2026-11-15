'use client';

import { useTranslation } from 'react-i18next';
import { IoCheckmark } from 'react-icons/io5';
import { formatPaise } from '@/lib/money';

interface DuesHeroProps {
  /** True when at least one charge is waiting to be paid. */
  hasPending: boolean;
  /** What is owed in total, as worked out by the server. */
  pendingTotalPaise: number;
}

/** The block at the top of the page: either "all clear", or the total owed and why booking is blocked. */
export function DuesHero({ hasPending, pendingTotalPaise }: DuesHeroProps) {
  const { t } = useTranslation();

  if (!hasPending) {
    return (
      <div className="flex items-center gap-3.5 bg-green-50 px-5 py-[22px]">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-green-600">
          <IoCheckmark size={22} color="#ffffff" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold text-slate-900">{t('dues.allClearTitle')}</p>
          <p className="mt-[3px] text-xs leading-[17px] text-slate-500">{t('dues.allClearSub')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-red-50 px-5 py-[22px]">
      <p className="text-[12.5px] font-semibold text-red-600">{t('dues.totalToPay')}</p>
      <p className="mt-0.5 text-[30px] font-extrabold tracking-[-0.5px] text-slate-900">{formatPaise(pendingTotalPaise)}</p>
      <p className="mt-[3px] text-xs leading-[17px] text-slate-500">{t('dues.blockedSub')}</p>
    </div>
  );
}
