'use client';

import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IoClose, IoInformationCircleOutline } from 'react-icons/io5';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { MAX_WALLET_PAISE, MIN_TOPUP_PAISE } from '@/lib/money-flow/constants';
import { formatPaise } from '@/lib/money-flow/format-paise';
import { TOPUP_PRESET_RUPEES, amountPaiseFromChoice } from '@/lib/money-flow/wallet/topup-amount';
import type { useTopup } from '@/lib/money-flow/wallet/use-topup';

/** The parts of useTopup this sheet draws. Keeping it narrow means the sheet can be tested without a payment. */
export type TopupSheetModel = Pick<
  ReturnType<typeof useTopup>,
  'presetRupees' | 'inputText' | 'setPreset' | 'setCustomText' | 'check' | 'submit' | 'isRunning' | 'checkoutOpen'
>;

interface TopupSheetProps {
  open: boolean;
  onClose: () => void;
  balancePaise: number;
  /** False when the balance could not be read: the sheet then does not claim how much room is left. */
  balanceKnown: boolean;
  topup: TopupSheetModel;
}

const RUPEE_NUMBER = new Intl.NumberFormat('en-IN');

/**
 * The "Add Money" sheet, like the phone app's: the amount box that follows the quick amounts, a hint that turns
 * red when the amount is not allowed, the wallet limit note, and the Add button. Add stays disabled until the
 * amount is valid, so a wrong amount is explained by the hint instead of by a pop-up. While a payment is running
 * nothing can change and the sheet cannot be closed. Once Razorpay's window is open the sheet steps out of the
 * way: an open sheet blocks taps everywhere outside itself, and that window lives outside it. It comes back,
 * with the amount still in the box, if the payment is cancelled or fails.
 */
export function TopupSheet({ open, onClose, balancePaise, balanceKnown, topup }: TopupSheetProps) {
  const { t } = useTranslation();
  const { presetRupees, inputText, setPreset, setCustomText, check, submit, isRunning, checkoutOpen } = topup;

  const maxAddPaise = balanceKnown ? Math.max(0, MAX_WALLET_PAISE - balancePaise) : null;
  const amountPaise = amountPaiseFromChoice({ presetRupees: null, customText: inputText });
  const invalid = !check.ok && (check.reason === 'below-minimum' || check.reason === 'above-maximum');
  const minRupees = MIN_TOPUP_PAISE / 100;
  const hint =
    maxAddPaise === null
      ? t('wallet.topup.hintMin', { min: minRupees })
      : t('wallet.topup.hint', { min: minRupees, max: RUPEE_NUMBER.format(Math.floor(maxAddPaise / 100)) });

  const handleClose = (): void => {
    if (isRunning) return;
    setCustomText('');
    onClose();
  };

  return (
    <Sheet
      open={open && !checkoutOpen}
      onOpenChange={(next) => {
        if (!next) handleClose();
      }}
    >
      <SheetContent side="bottom" showCloseButton={false} aria-describedby={undefined} className="rounded-t-[22px] border-0 bg-white">
        <form
          className="mx-auto w-full max-w-[480px] px-5 pb-7"
          onSubmit={(event) => {
            event.preventDefault();
            if (check.ok && !isRunning) void submit();
          }}
        >
          <div className="mx-auto mt-2.5 mb-3.5 h-1 w-9 rounded-sm bg-slate-200" />

          <div className="mb-[18px] flex items-center justify-between">
            <div>
              <SheetTitle className="text-[17px] font-bold text-slate-900">{t('wallet.addMoney')}</SheetTitle>
              {maxAddPaise !== null && (
                <p className="mt-0.5 text-xs text-slate-400">{`${t('wallet.maxAdd')} ${formatPaise(maxAddPaise)}`}</p>
              )}
            </div>
            <button
              type="button"
              aria-label={t('wallet.topup.close')}
              disabled={isRunning}
              onClick={handleClose}
              className="flex size-[30px] cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IoClose size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="mx-10 flex items-center justify-center border-b-[1.5px] border-slate-200 py-2.5">
            <span className="mr-1 text-[30px] font-bold text-slate-900">₹</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              placeholder="0"
              aria-label={t('wallet.enterAmount')}
              value={inputText}
              readOnly={isRunning}
              onChange={(event) => setCustomText(event.target.value)}
              style={{ width: `${Math.max(inputText.length, 1) + 0.5}ch` }}
              className="min-w-[2ch] max-w-full bg-transparent p-0 text-center text-[40px] font-extrabold text-slate-900 outline-none placeholder:text-slate-300"
            />
          </div>
          <p
            data-invalid={invalid}
            aria-live="polite"
            className={`mt-2 mb-[18px] text-center text-[11.5px] ${invalid ? 'text-red-600' : 'text-slate-400'}`}
          >
            {hint}
          </p>

          <div className="mb-4 flex gap-2.5">
            {TOPUP_PRESET_RUPEES.map((rupees) => {
              const selected = presetRupees === rupees;
              const noRoom = maxAddPaise !== null && rupees * 100 > maxAddPaise;
              return (
                <button
                  key={rupees}
                  type="button"
                  aria-pressed={selected}
                  disabled={noRoom || isRunning}
                  onClick={() => setPreset(rupees)}
                  className={`flex-1 cursor-pointer rounded-xl border py-2.5 text-[13.5px] font-semibold disabled:cursor-not-allowed ${
                    selected ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-900'
                  } ${noRoom ? 'text-slate-400 opacity-40' : ''}`}
                >
                  {`₹${rupees}`}
                </button>
              );
            })}
          </div>

          <div className="mb-4 flex items-center justify-center gap-1.5">
            <IoInformationCircleOutline size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
            <p className="text-[11.5px] text-slate-400">{t('wallet.rbiNote')}</p>
          </div>

          <button
            type="submit"
            disabled={!check.ok || isRunning}
            aria-busy={isRunning}
            className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-slate-900 py-3.5 text-[14.5px] font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isRunning ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                <span className="sr-only">{t('wallet.topup.processing')}</span>
              </>
            ) : amountPaise !== null ? (
              t('wallet.topup.addAmount', { amount: formatPaise(amountPaise) })
            ) : (
              t('wallet.addMoney')
            )}
          </button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
