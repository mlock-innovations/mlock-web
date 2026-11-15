'use client';

import { Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { TransactionDetailScreen } from '@/components/transaction-detail/TransactionDetailScreen';
import { readRouteId, resolveSource } from '@/lib/money-flow/detail/link-params';

function WalletDetailContent() {
  const params = useParams<{ id?: string | string[] }>();
  const source = resolveSource(useSearchParams().get('source'));
  return <TransactionDetailScreen id={readRouteId(params.id)} source={source} />;
}

export default function WalletDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-0 flex-1 bg-white" />}>
      <WalletDetailContent />
    </Suspense>
  );
}
