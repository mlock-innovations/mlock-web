'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Wallet, ChevronDown, Plus, CreditCard, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';
import { TopupSheet } from '@/components/wallet/TopupSheet';

interface WalletBalanceResponse { data: { balance_paise: number; is_locked: boolean } }
interface Transaction { id: string; type: string; amount_paise: number; balance_after_paise: number; created_at: string }
interface TransactionsResponse { data: { transactions: Transaction[]; total: number; page: number; limit: number } }
interface RazorpayPayment { id: string; amount_paise: number; status: string; payment_method: string | null; created_at: string }
interface RazorpayHistoryResponse { data: { payments: RazorpayPayment[] } }
type UnifiedItem = { source: 'wallet'; data: Transaction; sortTime: number } | { source: 'razorpay'; data: RazorpayPayment; sortTime: number };

const LIMIT = 15;

function formatAmount(paise: number): string { return `₹${(paise / 100).toFixed(0)}`; }
function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}
function getTxMeta(type: string): { label: string; isCredit: boolean } {
  switch (type) {
    case 'credit_admin': return { label: 'Admin Credit', isCredit: true };
    case 'credit_topup': return { label: 'Added Money', isCredit: true };
    case 'credit_refund': return { label: 'Refund', isCredit: true };
    case 'debit_booking': return { label: 'Booking Payment', isCredit: false };
    default: return { label: type.replace(/_/g, ' '), isCredit: false };
  }
}
function getRazorpayLabel(payment: RazorpayPayment): string {
  if (payment.status === 'failed') return 'Payment Failed';
  const method = payment.payment_method?.toLowerCase() ?? '';
  if (method === 'upi') return 'UPI Payment';
  if (method === 'card') return 'Card Payment';
  return 'Razorpay Payment';
}
function iconBg(isCredit: boolean, isWallet: boolean): string {
  if (isCredit) return '#f0fdf4';
  return isWallet ? '#fef2f2' : '#fff7ed';
}

export default function WalletPage() {
  const { token, ready } = useAuth();
  const queryClient = useQueryClient();
  const [topupOpen, setTopupOpen] = useState(false);

  const { data: balanceData, isLoading: loadingBalance, error: balanceError } = useQuery({
    queryKey: ['wallet-balance'],
    queryFn: async () => (await api.get<WalletBalanceResponse>('/api/v1/wallet/balance', token!)).data,
    enabled: ready && !!token,
  });

  // Paginated wallet transactions — matches mobile's useInfiniteQuery pattern exactly
  const {
    data: txPages,
    isLoading: loadingTx,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['wallet-transactions'],
    queryFn: async ({ pageParam = 1 }) => {
      const res = await api.get<TransactionsResponse>(`/api/v1/wallet/transactions?limit=${LIMIT}&page=${pageParam}`, token!);
      return res.data;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const totalPages = Math.ceil((lastPage?.total ?? 0) / (lastPage?.limit ?? LIMIT));
      const page = lastPage?.page ?? 1;
      return page < totalPages ? page + 1 : undefined;
    },
    enabled: ready && !!token,
  });

  // Razorpay history isn't paginated server-side yet — fetched once, merged in.
  const { data: rzpData, isLoading: loadingRzp } = useQuery({
    queryKey: ['razorpay-payments'],
    queryFn: async () => (await api.get<RazorpayHistoryResponse>('/api/v1/payments/history', token!)).data,
    enabled: ready && !!token,
  });

  const balance = balanceData?.balance_paise ?? 0;
  const walletItems: UnifiedItem[] = (txPages?.pages.flatMap(p => p?.transactions ?? []) ?? [])
    .map(tx => ({ source: 'wallet' as const, data: tx, sortTime: new Date(tx.created_at).getTime() }));
  const razorpayItems: UnifiedItem[] = (rzpData?.payments ?? [])
    .map(p => ({ source: 'razorpay' as const, data: p, sortTime: new Date(p.created_at).getTime() }));
  const unified = [...walletItems, ...razorpayItems].sort((a, b) => b.sortTime - a.sortTime);

  const loading = loadingBalance || loadingTx || loadingRzp;

  const refetchAll = () => {
    queryClient.invalidateQueries({ queryKey: ['wallet-balance'] });
    queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
    queryClient.invalidateQueries({ queryKey: ['razorpay-payments'] });
  };

  if (!ready || loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <Loader2 size={24} color="#94a3b8" className="animate-spin" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <div style={{ background: '#0f172a', padding: '56px 24px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>MLock Wallet</p>
        <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 8 }}>Available Balance</p>
        <p style={{ fontSize: 52, fontWeight: 900, color: '#fff', letterSpacing: '-1px', lineHeight: 1 }}>{formatAmount(balance)}</p>
        <button
          onClick={() => setTopupOpen(true)}
          style={{ marginTop: 24, display: 'flex', alignItems: 'center', gap: 8, background: '#22c55e', color: '#0f172a', fontWeight: 800, fontSize: 15, padding: '14px 32px', borderRadius: 16, border: 'none', cursor: 'pointer' }}
        >
          <Plus size={18} /> Add Money
        </button>
      </div>

      <div style={{ maxWidth: 640, margin: '0 auto', padding: '24px 20px' }}>
        {balanceError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, marginBottom: 16 }}>
            <AlertCircle size={14} color="#dc2626" />
            <span style={{ fontSize: 13, color: '#dc2626' }}>Failed to load wallet. Pull to refresh.</span>
          </div>
        )}

        <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 16 }}>Transaction History</p>

        {unified.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '64px 0' }}>
            <Wallet size={40} color="#cbd5e1" style={{ margin: '0 auto 12px' }} />
            <p style={{ fontSize: 15, fontWeight: 600, color: '#94a3b8' }}>No transactions yet</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {unified.map((item) => {
              const isWallet = item.source === 'wallet';
              const label = isWallet ? getTxMeta(item.data.type).label : getRazorpayLabel(item.data);
              const isCredit = isWallet ? getTxMeta(item.data.type).isCredit : false;
              return (
                <Link key={`${item.source}-${item.data.id}`} href={`/wallet/${item.data.id}`} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderBottom: '1px solid #f1f5f9', textDecoration: 'none' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: iconBg(isCredit, isWallet), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {isWallet ? <Wallet size={18} color={isCredit ? '#16a34a' : '#dc2626'} /> : <CreditCard size={18} color="#c2410c" />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</p>
                    <p style={{ fontSize: 12, color: '#94a3b8' }}>{formatDateTime(item.data.created_at)}</p>
                  </div>
                  <p style={{ fontSize: 15, fontWeight: 800, color: isCredit ? '#16a34a' : '#dc2626', flexShrink: 0 }}>
                    {isCredit ? '+' : '-'}{formatAmount(item.data.amount_paise)}
                  </p>
                </Link>
              );
            })}
          </div>
        )}

        {hasNextPage && (
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            style={{ width: '100%', padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'none', border: 'none', fontSize: 12, color: '#94a3b8', fontWeight: 600, cursor: 'pointer' }}
          >
            {isFetchingNextPage ? <Loader2 size={13} className="animate-spin" /> : <ChevronDown size={13} />} Load more
          </button>
        )}
      </div>

      {token && (
        <TopupSheet open={topupOpen} onOpenChange={setTopupOpen} currentBalancePaise={balance} token={token} onSuccess={refetchAll} />
      )}
    </div>
  );
}
