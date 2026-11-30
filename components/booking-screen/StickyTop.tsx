'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IoAlertCircle,
  IoCardOutline,
  IoLockOpen,
  IoLockOpenOutline,
  IoLogOutOutline,
  IoRefresh,
  IoTimeOutline,
  IoWalletOutline,
} from 'react-icons/io5';
import type { DoorButton } from '@/lib/bookings/door-button';
import { bigBlockStyle, compactRowStyle } from '@/lib/bookings/header-collapse';
import { heroText } from '@/lib/bookings/hero-text';
import { formatPaise } from '@/lib/money-flow/format-paise';
import type { Hero } from '@/lib/money-flow/overtime/booking-clock';
import { useSheetScrollProgress } from './sheet-scroll';

const TONE_CLASS = {
  normal: 'text-slate-900',
  warning: 'text-amber-600',
  overtime: 'text-red-600',
} as const;

/** The words for the two statuses an active booking can have. Written out in full so every text key can be found by searching. */
const STATUS_LABEL_KEY = {
  active: 'bookings.status.active',
  confirmed: 'bookings.status.confirmed',
} as const;

interface StickyTopProps {
  hero: Hero;
  /** The booking's status: "active" or "confirmed". Any other word is not shown, rather than guessed. */
  status: string;
  button: DoorButton;
  doorOpen: boolean;
  method: 'wallet' | 'razorpay';
  amountPaise: number;
  durationMinutes: number;
  isOpeningDoor: boolean;
  isCheckingOut: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenDoor: () => void;
  onCheckout: () => void;
  /** The full-size block: countdown, chips, door button and details card. It folds away while scrolling. */
  children: ReactNode;
}

const SMALL_BUTTON =
  'flex min-w-[132px] shrink-0 cursor-pointer items-center justify-center gap-[7px] rounded-[14px] bg-slate-900 px-5 py-[13px] text-[14.5px] font-extrabold text-white disabled:cursor-not-allowed disabled:bg-slate-400';

/** The amber box that takes the button's place when there is nothing to press: close the door. Same size as the button. */
const NOTICE =
  'flex min-w-[132px] shrink-0 items-center justify-center gap-[7px] rounded-[14px] border-[1.5px] border-amber-200 bg-amber-50 px-4 py-[13px] text-[14.5px] font-extrabold text-amber-800';

function Spinner() {
  return <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />;
}

/**
 * The part of the sheet that stays pinned at the top while the rest scrolls. At rest it is the full block; while
 * scrolling it fades into a compact row (door state, amount, and the one button that matters), like the phone app.
 */
export function StickyTop({
  hero,
  status,
  button,
  doorOpen,
  method,
  amountPaise,
  durationMinutes,
  isOpeningDoor,
  isCheckingOut,
  isRefreshing,
  onRefresh,
  onOpenDoor,
  onCheckout,
  children,
}: StickyTopProps) {
  const { t } = useTranslation();
  const progress = useSheetScrollProgress();
  const measuredRef = useRef<HTMLDivElement>(null);
  const [naturalPx, setNaturalPx] = useState(0);

  // The full block's real height, so it folds to exactly zero whatever its content.
  useEffect(() => {
    const node = measuredRef.current;
    if (node === null) return undefined;
    const measure = (): void => setNaturalPx(node.offsetHeight);
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);

  const big = bigBlockStyle(progress, naturalPx);
  const compact = compactRowStyle(progress);
  const MethodIcon = method === 'wallet' ? IoWalletOutline : IoCardOutline;
  // After checkout was asked for there is nothing to press here: the notice says how long is left to close the door.
  const closing = heroText(hero, doorOpen).compact;
  const closingText =
    closing === null ? t('bookings.hero.closeDoor') : closing.time === null ? t(closing.key) : t(closing.key, { time: closing.time });
  const inProgress = button.kind === 'checkout-in-progress';
  const NoticeIcon = inProgress ? (hero.kind === 'extra-time' ? IoAlertCircle : IoTimeOutline) : IoLockOpen;
  const noticeText = inProgress ? closingText : t('bookings.closeDoorButton');

  return (
    <div className={`sticky top-0 z-10 bg-white px-5 pb-4 pt-1 ${progress >= 1 ? 'shadow-[0_2px_6px_rgba(0,0,0,0.08)]' : ''}`}>
      <div className="relative mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          {status === 'active' || status === 'confirmed' ? (
            <>
              <span className={`size-[7px] rounded-full ${status === 'active' ? 'bg-green-600' : 'bg-blue-600'}`} aria-hidden="true" />
              <span className="text-[12.5px] font-bold text-slate-600">{t(STATUS_LABEL_KEY[status])}</span>
            </>
          ) : null}
        </span>
        <span
          aria-hidden="true"
          style={{ opacity: progress }}
          className={`pointer-events-none absolute inset-x-0 text-center text-[19px] font-black tabular-nums ${TONE_CLASS[hero.tone]}`}
        >
          {hero.value}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-busy={isRefreshing}
          aria-label={t('bookings.refresh')}
          className="relative flex size-[30px] cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-slate-50 disabled:cursor-default"
        >
          {isRefreshing ? (
            <span className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-500" aria-hidden="true" />
          ) : (
            <IoRefresh size={16} color="#64748b" aria-hidden="true" />
          )}
        </button>
      </div>

      <div
        style={{
          opacity: big.opacity,
          maxHeight: big.maxHeight,
          marginBottom: big.marginBottom,
        }}
        className="overflow-hidden"
        inert={progress >= 1}
      >
        <div ref={measuredRef}>{children}</div>
      </div>

      <div style={{ opacity: compact.opacity, height: compact.height }} className="overflow-hidden" inert={progress === 0}>
        <div className="flex h-[78px] items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-[7px]">
              <span className={`size-2 rounded-full ${doorOpen ? 'bg-amber-600' : 'bg-slate-400'}`} aria-hidden="true" />
              <span className="text-[13.5px] font-extrabold text-slate-900">
                {t(doorOpen ? 'bookings.doorOpenShort' : 'bookings.doorClosedShort')}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-[5px]">
              <MethodIcon size={13} color="#94a3b8" aria-hidden="true" />
              <span className="min-w-0 truncate text-[12.5px] font-semibold text-slate-500">
                {formatPaise(amountPaise)} · {t('bookings.durationMinutes', { minutes: durationMinutes })}
              </span>
            </div>
          </div>

          {button.kind === 'open-door' ? (
            <button type="button" className={SMALL_BUTTON} onClick={onOpenDoor} disabled={isOpeningDoor} aria-busy={isOpeningDoor}>
              {isOpeningDoor ? (
                <Spinner />
              ) : (
                <>
                  <IoLockOpenOutline size={15} aria-hidden="true" />
                  {t('bookings.openDoor')}
                </>
              )}
            </button>
          ) : button.kind === 'check-out' ? (
            <button type="button" className={SMALL_BUTTON} onClick={onCheckout} disabled={isCheckingOut} aria-busy={isCheckingOut}>
              {isCheckingOut ? (
                <Spinner />
              ) : (
                <>
                  <IoLogOutOutline size={15} aria-hidden="true" />
                  {t('bookings.checkout')}
                </>
              )}
            </button>
          ) : (
            <div className={NOTICE}>
              <NoticeIcon size={15} color="#d97706" aria-hidden="true" />
              <span>{noticeText}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
