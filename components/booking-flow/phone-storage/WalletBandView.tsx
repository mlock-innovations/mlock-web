import { useTranslation } from 'react-i18next';
import { IoAlertCircle, IoCheckmarkCircle, IoCloudOfflineOutline } from 'react-icons/io5';
import { formatPaise } from '@/lib/money-flow/format-paise';
import type { WalletBand } from '@/lib/money-flow/phone-storage/wallet-band';

interface WalletBandViewProps {
  band: WalletBand;
  onRetry: () => void;
  onAddMoney: () => void;
}

/** The strip under the notes that shows where the wallet stands against the minimum. */
export function WalletBandView({ band, onRetry, onAddMoney }: WalletBandViewProps) {
  const { t } = useTranslation();

  if (band.kind === 'loading') {
    return (
      <div className="mt-1.5 flex items-center justify-center bg-slate-50 px-5 py-3.5" role="status" aria-label={t('phoneStorage.checkingWallet')}>
        <span className="size-6 animate-spin rounded-full border-[3px] border-slate-200 border-t-slate-900 motion-reduce:animate-none" />
      </div>
    );
  }

  if (band.kind === 'unavailable') {
    return (
      <div className="mt-1.5 flex items-center gap-3 bg-red-50 px-5 py-3.5" role="alert">
        <IoCloudOfflineOutline size={20} color="#dc2626" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900">{t('phoneStorage.balanceUnavailable')}</p>
          <p className="mt-0.5 text-xs font-semibold text-red-600">{t('phoneStorage.balanceError')}</p>
        </div>
        <button type="button" onClick={onRetry} className="cursor-pointer text-[13px] font-bold text-red-600 underline">
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const enough = band.kind === 'enough';
  return (
    <div className={`mt-1.5 flex items-center gap-3 px-5 py-3.5 ${enough ? 'bg-green-50' : 'bg-red-50'}`}>
      {enough ? (
        <IoCheckmarkCircle size={20} color="#16a34a" aria-hidden="true" />
      ) : (
        <IoAlertCircle size={20} color="#dc2626" aria-hidden="true" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-900">
          {t('phoneStorage.walletLine', { amount: formatPaise(band.balancePaise) })}
        </p>
        <p className={`mt-0.5 text-xs font-semibold ${enough ? 'text-green-600' : 'text-red-600'}`}>
          {band.kind === 'short'
            ? t('phoneStorage.walletShort', { amount: formatPaise(band.shortfallPaise) })
            : t('phoneStorage.walletOk')}
        </p>
      </div>
      {band.kind === 'short' && (
        <button
          type="button"
          onClick={onAddMoney}
          className="shrink-0 cursor-pointer rounded-[10px] border border-[#fca5a5] bg-white px-3 py-2 text-[12.5px] font-bold text-red-600"
        >
          {t('phoneStorage.addMoney')}
        </button>
      )}
    </div>
  );
}
