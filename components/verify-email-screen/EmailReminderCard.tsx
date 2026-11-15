'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { IoChevronForward, IoMailUnreadOutline } from 'react-icons/io5';

/** The Profile page's nudge to verify an email that is saved but not verified yet. Optional: it blocks nothing. */
export function EmailReminderCard({ email }: { readonly email: string }) {
  const { t } = useTranslation();
  return (
    <Link href="/profile/verify-email" className="flex items-center gap-3 rounded-2xl bg-blue-50 px-5 py-[11px]">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-blue-100">
        <IoMailUnreadOutline size={17} color="#1d4ed8" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[13px] font-bold text-blue-900">{t('verifyEmail.reminderTitle')}</span>
        <span className="truncate text-[11.5px] font-medium text-blue-700">{t('verifyEmail.reminderSub', { email })}</span>
      </span>
      <IoChevronForward size={18} color="#1d4ed8" aria-hidden="true" />
    </Link>
  );
}
