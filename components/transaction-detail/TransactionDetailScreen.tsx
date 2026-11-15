'use client';

import { useTranslation } from 'react-i18next';
import { IoSearchOutline } from 'react-icons/io5';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Spinner } from '@/components/feedback/Spinner';
import { SubPageHeader } from '@/components/layout/SubPageHeader';
import { buildDetailView } from '@/lib/money-flow/detail/build-detail-view';
import type { DetailSource } from '@/lib/money-flow/detail/types';
import { useTransactionDetail } from '@/lib/money-flow/detail/use-transaction-detail';
import { useGoBack } from '@/lib/navigation/use-go-back';
import { TransactionDetailView } from './TransactionDetailView';

interface TransactionDetailScreenProps {
  id: string;
  source: DetailSource | null;
}

/**
 * One transaction in full. It keeps "could not load" (offer a retry) apart from "does not exist" (say so and
 * offer a way back), and it never replaces a page that is already showing because a refresh failed.
 */
export function TransactionDetailScreen({ id, source }: TransactionDetailScreenProps) {
  const { t } = useTranslation();
  const goBack = useGoBack('/wallet');
  const query = useTransactionDetail(id, source);

  let content;
  if (query.data !== undefined && query.data !== null) {
    content = <TransactionDetailView view={buildDetailView(query.data)} />;
  } else if (query.isPending) {
    content = (
      <div className="flex flex-1 items-center justify-center py-16">
        <Spinner label={t('common.loading')} className="size-7 text-slate-400" />
      </div>
    );
  } else if (query.isError) {
    content = <ErrorState error={query.error} onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;
  } else {
    content = (
      <div className="flex flex-1 flex-col items-center justify-center bg-white px-8 py-12">
        <div className="mb-5 flex size-[72px] items-center justify-center rounded-full bg-slate-100">
          <IoSearchOutline size={32} className="text-slate-500" aria-hidden="true" />
        </div>
        <h2 className="mb-2 text-center text-[19px] font-extrabold tracking-[-0.3px] text-slate-900">
          {t('detail.notFound.title')}
        </h2>
        <p className="mb-6 text-center text-[14px] leading-[21px] text-slate-500">{t('detail.notFound.message')}</p>
        <PrimaryButton onClick={goBack} className="min-w-[150px] px-[26px] py-[13px]">
          {t('detail.notFound.action')}
        </PrimaryButton>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <SubPageHeader title={t('wallet.transactionHistory')} onBack={goBack} maxWidth={640} />
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col bg-white">{content}</div>
    </div>
  );
}
