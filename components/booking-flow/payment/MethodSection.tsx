import { useTranslation } from 'react-i18next';
import { IoCardOutline, IoWalletOutline } from 'react-icons/io5';
import type { WalletRow } from '@/lib/booking-flow/payment/payment-check';
import { formatPaise } from '@/lib/money-flow/format-paise';
import type { PaymentMethod } from '@/lib/money-flow/types';
import { MethodRow } from './MethodRow';

interface MethodSectionProps {
  method: PaymentMethod;
  /** True while paying, so the choice cannot change under a payment in progress. */
  locked: boolean;
  wallet: WalletRow;
  onSelect: (method: PaymentMethod) => void;
}

/** "Use wallet balance": the wallet (with what it holds) and card or UPI, as two choices. */
export function MethodSection({ method, locked, wallet, onSelect }: MethodSectionProps) {
  const { t } = useTranslation();
  return (
    <section className="border-t border-slate-100 pt-[18px]" role="radiogroup" aria-label={t('payment.useWallet')}>
      <h2 className="mb-2 px-5 text-sm font-bold text-slate-900">{t('payment.useWallet')}</h2>
      <MethodRow
        icon={IoWalletOutline}
        iconColor="#16a34a"
        iconBg="#f0fdf4"
        title={t('wallet.title')}
        selected={method === 'wallet'}
        disabled={locked}
        onSelect={() => onSelect('wallet')}
      >
        {wallet.kind === 'loading' && (
          <span
            role="status"
            aria-label={t('common.loading')}
            className="mt-1 block size-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-slate-400 motion-reduce:animate-none"
          />
        )}
        {wallet.kind === 'unavailable' && <span className="text-amber-600">{t('payment.balanceUnavailable')}</span>}
        {wallet.kind === 'enough' && <span className="text-green-600">{t('payment.balance', { amount: formatPaise(wallet.balancePaise) })}</span>}
        {wallet.kind === 'short' && (
          <span className="text-red-600">
            {t('payment.balanceShort', { amount: formatPaise(wallet.balancePaise), short: formatPaise(wallet.shortfallPaise) })}
          </span>
        )}
      </MethodRow>
      <MethodRow
        icon={IoCardOutline}
        iconColor="#c2410c"
        iconBg="#fff7ed"
        title={t('payment.payNow')}
        selected={method === 'razorpay'}
        disabled={locked}
        onSelect={() => onSelect('razorpay')}
      >
        {t('payment.poweredBy')}
      </MethodRow>
    </section>
  );
}
