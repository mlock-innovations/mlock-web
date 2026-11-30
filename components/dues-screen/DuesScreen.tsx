'use client';

import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionBand } from '@/components/flat/SectionBand';
import { SubPageHeader } from '@/components/layout/SubPageHeader';
import { useGoBack } from '@/lib/navigation/use-go-back';
import { DueCard } from './DueCard';
import { DuesHero } from './DuesHero';
import { DuesHistory } from './DuesHistory';
import { useDuesScreen } from './useDuesScreen';

/** Everything the customer owes after a booking, with the two ways to pay it, and the charges paid before. */
export function DuesScreen() {
  const { t } = useTranslation();
  const screen = useDuesScreen();

  const goBack = useGoBack('/profile');

  let content: ReactNode;
  if (screen.status === 'loading') {
    content = (
      <div className="flex flex-1 items-center justify-center">
        <span className="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-slate-900" role="status" aria-label={t('common.loading')} />
      </div>
    );
  } else if (screen.status === 'error') {
    content = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm font-semibold text-slate-600">{t('dues.loadError')}</p>
        <button type="button" onClick={screen.retry} className="cursor-pointer rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">
          {t('common.retry')}
        </button>
      </div>
    );
  } else {
    const hasHistory = screen.historyRows.some((row) => row.kind !== 'header');
    content = (
      <div className="flex-1 pb-8">
        <DuesHero hasPending={screen.pending.length > 0} pendingTotalPaise={screen.pendingTotalPaise} />
        {screen.pending.map((due) => (
          <Fragment key={due.id}>
            <SectionBand />
            <DueCard
              due={due}
              wallet={screen.wallet}
              busy={screen.busy}
              confirming={screen.confirming}
              locale={screen.locale}
              onPayWallet={screen.payWithWallet}
              onPayRazorpay={screen.payWithRazorpay}
            />
          </Fragment>
        ))}
        {hasHistory && (
          <>
            <SectionBand />
            <DuesHistory rows={screen.historyRows} locale={screen.locale} />
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <SubPageHeader title={t('dues.title')} onBack={goBack} />
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col bg-white">{content}</div>
    </div>
  );
}
