'use client';

import Link from 'next/link';
import { IoChevronForward, IoLockClosed } from 'react-icons/io5';
import { useTranslation } from 'react-i18next';
import { bannerLevel, formatClock, type BannerLevel } from '@/lib/active-booking';
import { cn } from '@/lib/utils';

interface ActiveBookingBannerProps {
  reference: string;
  remainingSeconds: number;
  href?: string;
}

const LEVEL_STYLES: Record<BannerLevel, { accent: string; dot: string; chip: string }> = {
  normal: { accent: 'text-green-400', dot: 'bg-green-400', chip: 'bg-green-600' },
  expiringSoon: { accent: 'text-amber-400', dot: 'bg-amber-400', chip: 'bg-amber-600' },
  urgent: { accent: 'text-red-400', dot: 'bg-red-400', chip: 'bg-red-600' },
};

// The dark bar above the tab bar that shows the running booking and its countdown. The base is the same
// dark colour for every state; only the accent colour and the timer chip change, so the number that
// matters stands out.
export function ActiveBookingBanner({ reference, remainingSeconds, href = '/bookings' }: ActiveBookingBannerProps) {
  const { t } = useTranslation();
  const level = bannerLevel(remainingSeconds);
  const styles = LEVEL_STYLES[level];
  const isOvertime = remainingSeconds <= 0;
  const pulses = level === 'urgent';

  return (
    <Link href={href} className="flex items-center justify-between bg-banner px-4 py-3 active:opacity-85">
      <span className="flex min-w-0 flex-1 items-center gap-[10px]">
        <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-white/[0.08]">
          <IoLockClosed size={15} className={styles.accent} aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-[6px]">
            <span
              aria-hidden="true"
              data-pulse={pulses ? 'true' : 'false'}
              className={cn(
                'size-[6px] shrink-0 rounded-full',
                styles.dot,
                pulses && 'animate-[banner-pulse_1.2s_ease-in-out_infinite] motion-reduce:animate-none',
              )}
            />
            <span className="truncate text-[10px] font-bold tracking-[0.5px] text-white/50">
              {isOvertime ? t('activeBanner.overtime') : t('activeBanner.active')}
            </span>
          </span>
          <span className="mt-[2px] truncate text-[13px] font-bold text-white">{reference}</span>
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span
          className={cn(
            'rounded-[9px] px-[11px] py-[6px] text-[14px] font-extrabold text-white tabular-nums',
            styles.chip,
          )}
        >
          {isOvertime ? '+' : ''}
          {formatClock(remainingSeconds)}
        </span>
        <IoChevronForward size={15} className="text-white/40" aria-hidden="true" />
      </span>
    </Link>
  );
}
