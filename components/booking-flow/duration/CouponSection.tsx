import { useTranslation } from 'react-i18next';
import { IoCloseCircle, IoPricetag } from 'react-icons/io5';
import { COUPON_MAX_LENGTH } from '@/lib/money-flow/pricing/coupon';
import type { CouponState } from '@/lib/money-flow/pricing/coupon';
import { cn } from '@/lib/utils';

interface CouponSectionProps {
  state: CouponState;
  /** The code being checked or applied; null when none. */
  appliedCode: string | null;
  input: string;
  /** Words to show under the box when a code was refused, or null. */
  error: string | null;
  onInput: (text: string) => void;
  onApply: () => void;
  onRemove: () => void;
}

/** The coupon box: an input with Apply, then "Checking...", then "applied" with a remove button. */
export function CouponSection({ state, appliedCode, input, error, onInput, onApply, onRemove }: CouponSectionProps) {
  const { t } = useTranslation();
  const canApply = input.trim() !== '';
  return (
    <section className="border-t border-slate-100 px-5 py-[18px]">
      <h2 className="mb-3 text-sm font-bold text-slate-900">{t('duration.couponTitle')}</h2>

      {state === 'checking' && (
        <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-3" role="status">
          <span className="size-4 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" />
          <p className="text-[13.5px] font-semibold text-slate-500">{t('duration.couponChecking', { code: appliedCode ?? '' })}</p>
        </div>
      )}

      {state === 'applied' && (
        <div className="flex items-center gap-2 rounded-xl bg-green-50 px-3.5 py-3">
          <IoPricetag size={16} color="#16a34a" aria-hidden="true" />
          <p className="flex-1 text-[13.5px] font-bold text-green-600">{t('duration.couponApplied', { code: appliedCode ?? '' })}</p>
          <button type="button" onClick={onRemove} aria-label={t('duration.couponRemove')} className="cursor-pointer p-0.5">
            <IoCloseCircle size={18} color="#94a3b8" aria-hidden="true" />
          </button>
        </div>
      )}

      {(state === 'none' || state === 'unconfirmed') && (
        <form
          className="flex gap-2.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (canApply) onApply();
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(event) => onInput(event.target.value)}
            placeholder={t('duration.couponPlaceholder')}
            aria-label={t('duration.couponPlaceholder')}
            maxLength={COUPON_MAX_LENGTH}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-[11px] text-base font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 focus:border-slate-400 md:text-[13.5px]"
          />
          <button
            type="submit"
            disabled={!canApply}
            className={cn(
              'rounded-xl px-5 text-[13.5px] font-bold text-white',
              canApply ? 'cursor-pointer bg-slate-900' : 'cursor-not-allowed bg-slate-300',
            )}
          >
            {t('duration.couponApply')}
          </button>
        </form>
      )}

      {error !== null && (
        <p className="mt-2 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
