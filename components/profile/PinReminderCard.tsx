'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { IoChevronForward, IoKeypadOutline } from 'react-icons/io5';
import type { PinSetupMode } from '@/lib/booking-flow/routes';

/**
 * Profile's nudge about the storage PIN: no PIN yet, or only a temporary one that must be changed before a phone
 * can be stored. It blocks nothing; it opens the PIN page.
 */
export function PinReminderCard({ mode }: { readonly mode: PinSetupMode }) {
  const { t } = useTranslation();
  const change = mode === 'change';
  return (
    <Link href={`/profile/pin?mode=${mode}`} className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-[11px]">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-amber-100">
        <IoKeypadOutline size={17} color="#b45309" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[13px] font-bold text-amber-800">{t(change ? 'pin.reminderChangeTitle' : 'pin.reminderCreateTitle')}</span>
        <span className="text-[11.5px] font-medium text-amber-700">{t(change ? 'pin.reminderChangeSub' : 'pin.reminderCreateSub')}</span>
      </span>
      <IoChevronForward size={18} color="#b45309" aria-hidden="true" />
    </Link>
  );
}
