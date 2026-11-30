'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IoCloudOfflineOutline, IoFunnelOutline, IoWalletOutline } from 'react-icons/io5';
import { PaymentVerifyingDialog } from '@/components/dialogs/PaymentVerifyingDialog';
import { PageHeader } from '@/components/layout/PageHeader';
import { LoadMoreSentinel } from '@/components/lists/LoadMoreSentinel';
import { TopupSheet } from './TopupSheet';
import { TransactionRow } from './TransactionRow';
import { useWalletScreen } from './useWalletScreen';
import type { WalletScreenModel } from './useWalletScreen';
import { WalletFilters } from './WalletFilters';
import { WalletHero } from './WalletHero';

function Spinner({ label, small = false }: { label: string; small?: boolean }) {
  const size = small ? 'size-6 border-2 border-slate-200 border-t-slate-400' : 'size-8 border-[3px] border-slate-200 border-t-slate-900';
  return <span role="status" aria-label={label} className={`inline-block animate-spin rounded-full ${size}`} />;
}

function RetryButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="cursor-pointer rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white">
      {label}
    </button>
  );
}

/** The wallet: the balance and Add Money, then every payment in one history that can be filtered. */
export function WalletScreen() {
  const { t } = useTranslation();
  const screen = useWalletScreen();
  const { hero, topup, history, filters } = screen;

  // The confirming dialog keeps showing its last state while it closes, instead of flashing an empty one.
  const [shown, setShown] = useState<WalletScreenModel['verify']>(null);
  if (screen.verify !== null && screen.verify !== shown) setShown(screen.verify);

  const searching = history.isFetchingNextPage || history.sentinelActive;

  let list: ReactNode;
  if (history.status === 'loading') {
    list = (
      <div className="flex justify-center py-12">
        <Spinner label={t('common.loading')} />
      </div>
    );
  } else if (history.status === 'error') {
    list = (
      <div className="flex flex-col items-center gap-2 py-12">
        <IoCloudOfflineOutline size={40} color="#94a3b8" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-slate-400">{t('wallet.loadError')}</p>
        <RetryButton label={t('common.retry')} onClick={history.retry} />
      </div>
    );
  } else if (history.isEmpty) {
    list = (
      <div className="flex flex-col items-center gap-2 py-12">
        <IoWalletOutline size={40} color="#cbd5e1" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-slate-400">{t('wallet.noTransactions')}</p>
      </div>
    );
  } else if (filters.rows.length === 0) {
    list = (
      <div className="flex flex-col items-center gap-2 py-12">
        {history.loadMoreFailed ? (
          <>
            <p className="text-sm font-semibold text-slate-400">{t('wallet.loadMoreFailed')}</p>
            <RetryButton label={t('common.retry')} onClick={history.loadMore} />
          </>
        ) : searching ? (
          <Spinner label={t('common.loading')} small />
        ) : (
          <>
            <IoFunnelOutline size={36} color="#cbd5e1" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-slate-400">{t('wallet.noMatch')}</p>
            <button type="button" onClick={filters.clear} className="cursor-pointer text-[13px] font-semibold text-blue-600">
              {t('wallet.clearFilters')}
            </button>
          </>
        )}
      </div>
    );
  } else {
    list = (
      <div>
        {filters.rows.map((row) =>
          row.kind === 'header' ? (
            <h3 key={row.key} className="pt-3.5 pb-1 text-xs font-bold text-slate-400">
              {row.label}
            </h3>
          ) : (
            <TransactionRow key={row.key} item={row.item} />
          ),
        )}
        {history.isFetchingNextPage && (
          <div className="flex justify-center py-4">
            <Spinner label={t('common.loading')} small />
          </div>
        )}
        {history.loadMoreFailed && (
          <div className="flex flex-col items-center gap-2 py-4">
            <p className="text-sm font-semibold text-slate-400">{t('wallet.loadMoreFailed')}</p>
            <RetryButton label={t('common.retry')} onClick={history.loadMore} />
          </div>
        )}
        <LoadMoreSentinel active={history.sentinelActive} onVisible={history.loadMore} resetKey={filters.matchCount} />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div data-testid="wallet-pinned" className="sticky top-0 z-10">
        <PageHeader title={t('wallet.title')} />
        <div className="mx-auto flow-root w-full max-w-[640px] bg-white pb-2 shadow-[0_1px_0_#f1f5f9]">
          <WalletHero balance={hero.balance} dues={hero.dues} onRetry={hero.onRetry} onAddMoney={hero.onAddMoney} />
          <div className="px-5 pt-6">
            <h2 className="mb-4 text-[15px] font-bold text-slate-900">{t('wallet.transactionHistory')}</h2>
            <WalletFilters flow={filters.flow} type={filters.type} onFlowChange={filters.setFlow} onTypeChange={filters.setType} />
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col bg-white px-5 pb-8">{list}</div>
      <TopupSheet
        open={topup.open}
        onClose={topup.onClose}
        balancePaise={topup.balancePaise}
        balanceKnown={topup.balanceKnown}
        topup={topup.model}
      />
      <PaymentVerifyingDialog
        visible={screen.verify !== null}
        status={shown?.status ?? 'verifying'}
        amountPaise={shown?.amountPaise ?? 0}
        onDismiss={screen.dismissVerify}
      />
    </div>
  );
}
