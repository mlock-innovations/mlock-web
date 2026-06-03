'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';
import {


  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Loader2,
  AlertCircle,
  ChevronDown,
  Plus,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface WalletBalance {
  data: {
    balance_paise: number;
    is_locked: boolean;
    updated_at: string;
  };
}

interface Transaction {
  id: string;
  type: string;
  amount_paise: number;
  balance_after_paise: number;
  description: string;
  reference_type: string | null;
  created_at: string;
}

interface TransactionsResponse {
  data: {
    transactions: Transaction[];
    total: number;
    page: number;
    limit: number;
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatAmount(paise: number): string {
  return `₹${(paise / 100).toFixed(0)}`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function isCredit(type: string): boolean {
  return type.startsWith('credit_');
}

function getTransactionLabel(type: string): string {
  switch (type) {
    case 'debit_booking': return 'Booking Payment';
    case 'credit_admin': return 'Admin Credit';
    case 'credit_topup': return 'Wallet Top-up';
    case 'credit_refund': return 'Refund';
    case 'debit_expired': return 'Expired Booking';
    default: return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
}

// ─── Transaction Row ──────────────────────────────────────────────────────────

function TransactionRow({ tx }: { tx: Transaction }) {
  const credit = isCredit(tx.type);

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      padding: '14px 0',
      borderBottom: '1px solid rgba(0,0,0,0.05)',
    }}>
      {/* Icon */}
      <div style={{
        width: '36px',
        height: '36px',
        borderRadius: '10px',
        background: credit ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        {credit
          ? <ArrowDownLeft size={16} color="#059669" />
          : <ArrowUpRight size={16} color="#dc2626" />
        }
      </div>

      {/* Label + date */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--black)', marginBottom: '2px' }}>
          {getTransactionLabel(tx.type)}
        </p>
        <p style={{ fontSize: '11px', color: 'var(--gray)' }}>
          {formatDateTime(tx.created_at)}
        </p>
      </div>

      {/* Amount + balance */}
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <p style={{ fontSize: '14px', fontWeight: 600, color: credit ? '#059669' : '#dc2626', marginBottom: '2px' }}>
          {credit ? '+' : '-'}{formatAmount(tx.amount_paise)}
        </p>
        <p style={{ fontSize: '10px', color: '#9ca3af' }}>
          Bal: {formatAmount(tx.balance_after_paise)}
        </p>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const LIMIT = 10;

export default function WalletPage() {
  const router = useRouter();
  const { token, userId, ready } = useAuth();

  const [balance, setBalance] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMore = transactions.length < total;

  const fetchBalance = useCallback(async () => {
    if (!token || !userId) return;
    try {
      const data = await api.get<WalletBalance>('/api/v1/wallet/balance', token ?? undefined);
      setBalance(data.data.balance_paise);
      setIsLocked(data.data.is_locked);
    } catch {
      setError('Failed to load wallet.');
    }
  }, [token, userId]);

  const fetchTransactions = useCallback(async (currentPage: number, append: boolean) => {
    if (!token || !userId) return;
    if (append) setLoadingMore(true);
    try {
      const data = await api.get<TransactionsResponse>(
        `/api/v1/wallet/transactions?limit=${LIMIT}&page=${currentPage}`,
        token ?? undefined
      );
      const fetched = data.data?.transactions ?? [];
      setTransactions(prev => append ? [...prev, ...fetched] : fetched);
      setTotal(data.data?.total ?? 0);
    } catch {
      setError('Failed to load transactions.');
    } finally {
      setLoadingMore(false);
    }
  }, [token, userId]);

  useEffect(() => {
    if (ready && token && userId) {
      Promise.all([fetchBalance(), fetchTransactions(1, false)])
        .finally(() => setLoading(false));
    }
  }, [ready, token, userId, fetchBalance, fetchTransactions]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchTransactions(nextPage, true);
  };

  if (!ready || loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--gray-light)' }}>
        <Loader2 size={20} color="#9ca3af" style={{ animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--gray-light)' }}>

      {/* Header */}
      <div style={{
        background: '#fff',
        borderBottom: '1px solid rgba(0,0,0,0.06)',
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}>
        <div style={{ maxWidth: '560px', margin: '0 auto', padding: '0 20px', height: '56px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={() => router.back()}
            style={{ width: '32px', height: '32px', borderRadius: '50%', border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <ArrowLeft size={16} color="#6b7280" />
          </button>
          <h1 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--black)', flex: 1 }}>MLock Wallet</h1>
        </div>
      </div>

      <div style={{ maxWidth: '560px', margin: '0 auto', padding: '20px' }}>

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: '12px', marginBottom: '16px' }}>
            <AlertCircle size={14} color="#dc2626" />
            <span style={{ fontSize: '13px', color: '#dc2626' }}>{error}</span>
          </div>
        )}

        {/* Balance card */}
        <div style={{
          background: 'var(--blue)',
          borderRadius: '20px',
          padding: '28px 24px',
          marginBottom: '16px',
          position: 'relative',
          overflow: 'hidden',
        }}>
          {/* Background decoration */}
          <div style={{
            position: 'absolute',
            top: '-40px',
            right: '-40px',
            width: '160px',
            height: '160px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
          }} />
          <div style={{
            position: 'absolute',
            bottom: '-60px',
            right: '40px',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.04)',
          }} />

          <div style={{ position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Wallet size={14} color="rgba(255,255,255,0.7)" />
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.7)', fontWeight: 500, letterSpacing: '0.04em' }}>
                AVAILABLE BALANCE
              </span>
            </div>
            <div style={{ fontSize: '40px', fontWeight: 700, color: '#fff', letterSpacing: '-1px', marginBottom: '4px' }}>
              {balance !== null ? formatAmount(balance) : '—'}
            </div>
            {isLocked && (
              <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)', marginBottom: '4px' }}>
                Wallet is temporarily locked
              </div>
            )}
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginTop: '4px' }}>
              Max balance: ₹2,000
            </div>
          </div>
        </div>

        {/* Add money button */}
        <button
          onClick={() => router.push('/wallet/topup')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '14px',
            borderRadius: '14px',
            background: '#fff',
            border: '1px solid rgba(0,113,227,0.2)',
            color: 'var(--blue)',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: '24px',
          }}
        >
          <Plus size={16} />
          Add Money
        </button>

        {/* Transactions */}
        <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--black)' }}>Transactions</h2>
            {total > 0 && (
              <span style={{ fontSize: '11px', color: 'var(--gray)' }}>{total} total</span>
            )}
          </div>

          {transactions.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center' }}>
              <p style={{ fontSize: '13px', color: 'var(--gray)' }}>No transactions yet</p>
            </div>
          ) : (
            <div style={{ padding: '0 20px' }}>
              {transactions.map(tx => (
                <TransactionRow key={tx.id} tx={tx} />
              ))}
            </div>
          )}

          {hasMore && (
            <button
              onClick={handleLoadMore}
              disabled={loadingMore}
              style={{
                width: '100%',
                padding: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                background: 'none',
                border: 'none',
                borderTop: '1px solid rgba(0,0,0,0.05)',
                fontSize: '12px',
                color: '#9ca3af',
                cursor: 'pointer',
                opacity: loadingMore ? 0.5 : 1,
              }}
            >
              {loadingMore
                ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                : <ChevronDown size={13} />
              }
              Load more
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
