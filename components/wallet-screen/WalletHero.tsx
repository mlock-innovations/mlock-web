'use client';

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { IoAdd, IoAlertCircle, IoChevronForward, IoLockClosed, IoReceiptOutline } from 'react-icons/io5';
import { formatPaise } from '@/lib/money-flow/format-paise';

/** What the card knows about the balance. "unavailable" is a failed read, which must never look like Rs. 0. */
export type WalletHeroBalance =
  | { readonly status: 'loading' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'ready'; readonly paise: number; readonly locked: boolean };

export interface WalletHeroDues {
  /** True when the person owes outstanding charges. */
  readonly due: boolean;
  /** How much is owed in paise; 0 when the amount is not known. */
  readonly pendingTotalPaise: number;
}

interface WalletHeroProps {
  balance: WalletHeroBalance;
  dues: WalletHeroDues;
  onRetry: () => void;
  onAddMoney: () => void;
}

const DUES_PATH = '/outstanding-charges';
const FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-white/70';

/**
 * The dark balance card at the top of the wallet, like the phone app's: the balance (or why it is not shown),
 * the green Add Money button, and either a red banner when charges are owed or a quiet link to them. It only
 * draws what it is given; the screen reads the balance and the charges.
 */
export function WalletHero({ balance, dues, onRetry, onAddMoney }: WalletHeroProps) {
  const { t } = useTranslation();
  const canAdd = balance.status === 'ready';

  return (
    <section className="mx-5 mt-2 flex flex-col items-center rounded-[20px] bg-[#0f172a] px-6 pt-6 pb-[22px] text-center">
      {balance.status === 'loading' && (
        <div role="status" aria-label={t('wallet.hero.loading')} className="mt-1 mb-1.5">
          <Loader2 className="size-8 animate-spin text-white" aria-hidden="true" />
        </div>
      )}

      {balance.status === 'unavailable' && (
        <div className="my-2 flex flex-col items-center">
          <p className="mb-0.5 text-[12.5px] font-medium text-[#fca5a5]">{t('wallet.hero.balanceUnavailable')}</p>
          <button
            type="button"
            onClick={onRetry}
            className={`mt-1.5 cursor-pointer rounded font-bold text-white underline ${FOCUS}`}
          >
            {t('wallet.hero.retry')}
          </button>
        </div>
      )}

      {balance.status === 'ready' && (
        <>
          <p className="mb-0.5 text-[12.5px] font-medium text-slate-400">{t('wallet.availableBalance')}</p>
          <p className="text-[40px] leading-tight font-extrabold tracking-[-1.5px] text-white">{formatPaise(balance.paise)}</p>
          {balance.locked && (
            <span className="mt-2 flex items-center gap-1 rounded-xl bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">
              <IoLockClosed size={12} aria-hidden="true" />
              {t('wallet.walletLocked')}
            </span>
          )}
        </>
      )}

      <button
        type="button"
        disabled={!canAdd}
        onClick={onAddMoney}
        className={`mt-4 flex cursor-pointer items-center gap-2 rounded-xl bg-[#22c55e] px-7 py-[11px] text-sm font-extrabold text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
      >
        <IoAdd size={18} aria-hidden="true" />
        {t('wallet.addMoney')}
      </button>

      {dues.due ? (
        <Link
          href={DUES_PATH}
          className={`mt-3 flex w-full items-center gap-2 rounded-xl bg-[rgba(220,38,38,0.15)] px-3.5 py-2.5 text-left ${FOCUS}`}
        >
          <IoAlertCircle size={16} className="shrink-0 text-[#fca5a5]" aria-hidden="true" />
          <span className="flex-1">
            <span className="block text-xs font-bold text-[#fca5a5]">
              {dues.pendingTotalPaise > 0
                ? t('wallet.hero.duesAmount', { amount: formatPaise(dues.pendingTotalPaise) })
                : t('wallet.hero.duesTapToView')}
            </span>
            {dues.pendingTotalPaise > 0 && (
              <span className="mt-px block text-[11px] font-medium text-[#fca5a5] opacity-85">{t('wallet.hero.duesPayToBook')}</span>
            )}
          </span>
          <IoChevronForward size={16} className="shrink-0 text-[#fca5a5]" aria-hidden="true" />
        </Link>
      ) : (
        <Link
          href={DUES_PATH}
          className={`mt-3.5 flex items-center justify-center gap-1.5 rounded-[14px] border border-[rgba(148,163,184,0.18)] bg-[rgba(148,163,184,0.12)] px-3 py-1.5 text-xs font-semibold text-slate-300 ${FOCUS}`}
        >
          <IoReceiptOutline size={14} className="text-slate-400" aria-hidden="true" />
          {t('wallet.hero.duesLink')}
          <IoChevronForward size={14} className="text-slate-400" aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}
