'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Lock, Info, Calendar, Wallet, ShieldCheck, CreditCard, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';

type WalletTxType = 'credit_topup' | 'credit_refund' | 'credit_cashback' | 'credit_admin' | 'debit_booking' | 'debit_admin';
interface WalletTransaction {
  id: string; wallet_id: string; type: WalletTxType;
  amount_paise: number; balance_after_paise: number;
  reference_id: string | null; reference_type: string | null; description: string | null; created_at: string;
}
interface RazorpayPayment {
  id: string; booking_id: string; amount_paise: number; status: string;
  payment_method: string | null; razorpay_payment_id: string | null; captured_at: string | null; created_at: string;
}
interface TxListResponse { data: { transactions: WalletTransaction[] } }
interface RzpListResponse { data: { payments: RazorpayPayment[] } }

function formatPaise(paise: number): string { return `₹${(paise / 100).toFixed(0)}`; }
function formatDateFull(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
}
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
}
function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
}

function getWalletMeta(type: WalletTxType): { label: string; icon: React.ElementType; color: string; bg: string; isCredit: boolean; category: string } {
  switch (type) {
    case 'credit_topup': return { label: 'Money Added', icon: Wallet, color: '#16a34a', bg: '#f0fdf4', isCredit: true, category: 'Top-up' };
    case 'credit_refund': return { label: 'Refund Received', icon: Wallet, color: '#2563eb', bg: '#eff6ff', isCredit: true, category: 'Refund' };
    case 'credit_cashback': return { label: 'Cashback Earned', icon: Wallet, color: '#7c3aed', bg: '#f5f3ff', isCredit: true, category: 'Cashback' };
    case 'credit_admin': return { label: 'Admin Credit', icon: ShieldCheck, color: '#0891b2', bg: '#ecfeff', isCredit: true, category: 'Admin' };
    case 'debit_booking': return { label: 'Locker Payment', icon: Lock, color: '#dc2626', bg: '#fef2f2', isCredit: false, category: 'Booking' };
    case 'debit_admin': return { label: 'Admin Debit', icon: ShieldCheck, color: '#dc2626', bg: '#fef2f2', isCredit: false, category: 'Admin' };
  }
}
function getRazorpayMeta(payment: RazorpayPayment): { label: string; icon: React.ElementType; color: string; bg: string; category: string } {
  const method = payment.payment_method?.toLowerCase() ?? '';
  if (payment.status === 'captured') {
    if (method === 'upi') return { label: 'UPI Payment', icon: CreditCard, color: '#7c3aed', bg: '#f5f3ff', category: 'UPI' };
    if (method === 'card') return { label: 'Card Payment', icon: CreditCard, color: '#0891b2', bg: '#ecfeff', category: 'Card' };
    if (method === 'netbanking') return { label: 'Net Banking', icon: CreditCard, color: '#0891b2', bg: '#ecfeff', category: 'Net Banking' };
    return { label: 'Razorpay Payment', icon: CreditCard, color: '#c2410c', bg: '#fff7ed', category: 'Razorpay' };
  }
  if (payment.status === 'failed') return { label: 'Payment Failed', icon: CreditCard, color: '#dc2626', bg: '#fef2f2', category: 'Failed' };
  return { label: 'Payment', icon: CreditCard, color: '#64748b', bg: '#f8fafc', category: 'Razorpay' };
}

function Card({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', borderRadius: 18, padding: 18, marginBottom: 14, border: '1px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Icon size={16} color="#64748b" />
        <span style={{ fontSize: 12, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</span>
      </div>
      {children}
    </div>
  );
}
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '9px 0', gap: 16 }}>
      <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500, flexShrink: 0 }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textAlign: 'right' }}>{value}</span>
    </div>
  );
}
function Divider() { return <div style={{ height: 1, background: '#f1f5f9' }} />; }

export default function TransactionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const { token, ready } = useAuth();

  // Neither endpoint supports fetch-by-id directly, so we pull recent lists
  // and find the matching row — mirrors mobile's TransactionDetailScreen exactly,
  // which does the same client-side find() rather than a dedicated detail endpoint.
  const { data: txList, isLoading: loadingTx } = useQuery({
    queryKey: ['transaction-detail-lookup', id],
    queryFn: async () => (await api.get<TxListResponse>('/api/v1/wallet/transactions?limit=100&page=1', token!)).data.transactions,
    enabled: ready && !!token,
  });
  const { data: rzpList, isLoading: loadingRzp } = useQuery({
    queryKey: ['razorpay-detail-lookup', id],
    queryFn: async () => (await api.get<RzpListResponse>('/api/v1/payments/history', token!)).data.payments,
    enabled: ready && !!token,
  });

  const walletTx = txList?.find(t => t.id === id);
  const razorpayTx = rzpList?.find(p => p.id === id);
  const loading = loadingTx || loadingRzp;
  const notFound = !loading && !walletTx && !razorpayTx;

  if (!ready || loading) {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 size={24} className="animate-spin" color="#94a3b8" /></div>;
  }
  if (notFound) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
        <AlertCircle size={24} color="#dc2626" />
        <p style={{ fontSize: 14, color: '#dc2626' }}>Transaction not found.</p>
      </div>
    );
  }

  const Header = (
    <div style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12, position: 'sticky', top: 0, zIndex: 10 }}>
      <button onClick={() => router.back()} style={{ width: 36, height: 36, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ArrowLeft size={20} color="#0f172a" />
      </button>
      <p style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Transaction History</p>
    </div>
  );

  if (razorpayTx) {
    const meta = getRazorpayMeta(razorpayTx);
    const isCaptured = razorpayTx.status === 'captured';
    return (
      <div style={{ minHeight: '100vh', background: '#f1f5f9' }}>
        {Header}
        <div style={{ maxWidth: 640, margin: '0 auto', padding: '16px 20px 40px' }}>
          <div style={{ background: meta.bg, borderRadius: 20, padding: 28, textAlign: 'center', marginBottom: 12 }}>
            <div style={{ width: 72, height: 72, borderRadius: 36, background: `${meta.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <meta.icon size={30} color={meta.color} />
            </div>
            <p style={{ fontSize: 40, fontWeight: 900, color: meta.color, letterSpacing: '-1px', marginBottom: 6 }}>-{formatPaise(razorpayTx.amount_paise)}</p>
            <p style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{meta.label}</p>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 10 }}>{formatDate(razorpayTx.created_at)}</p>
            <span style={{ background: `${meta.color}18`, color: meta.color, fontSize: 12, fontWeight: 700, padding: '5px 14px', borderRadius: 20 }}>{meta.category}</span>
          </div>
          <Card icon={Info} title="Payment Info">
            <InfoRow label="Payment ID" value={razorpayTx.id.toUpperCase().slice(0, 8)} />
            <Divider />
            <InfoRow label="Booking ID" value={razorpayTx.booking_id.toUpperCase().slice(0, 8)} />
            <Divider />
            <InfoRow label="Amount" value={formatPaise(razorpayTx.amount_paise)} />
            <Divider />
            <InfoRow label="Method" value={razorpayTx.payment_method ? razorpayTx.payment_method.replace(/\b\w/g, c => c.toUpperCase()) : 'Unknown'} />
            {razorpayTx.razorpay_payment_id && (<><Divider /><InfoRow label="Razorpay Ref" value={razorpayTx.razorpay_payment_id} /></>)}
          </Card>
          <Card icon={Calendar} title="Date & Time">
            <InfoRow label="Created" value={formatDate(razorpayTx.created_at)} />
            <Divider />
            <InfoRow label="Time" value={formatTime(razorpayTx.created_at)} />
            {razorpayTx.captured_at && (<><Divider /><InfoRow label="Captured At" value={formatDateTime(razorpayTx.captured_at)} /></>)}
          </Card>
          <Card icon={ShieldCheck} title="Status">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0' }}>
              <span style={{ width: 8, height: 8, borderRadius: 4, background: isCaptured ? '#16a34a' : '#dc2626' }} />
              <span style={{ fontSize: 14, fontWeight: 700, color: isCaptured ? '#16a34a' : '#dc2626' }}>{isCaptured ? 'Captured' : razorpayTx.status.replace(/\b\w/g, c => c.toUpperCase())}</span>
              <span style={{ fontSize: 12, color: '#64748b' }}>· {isCaptured ? 'Payment received successfully' : 'Payment was not completed'}</span>
            </div>
            <Divider />
            <InfoRow label="Gateway" value="Razorpay" />
          </Card>
        </div>
      </div>
    );
  }

  const t = walletTx!;
  const meta = getWalletMeta(t.type);
  const balanceBefore = meta.isCredit ? t.balance_after_paise - t.amount_paise : t.balance_after_paise + t.amount_paise;

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9' }}>
      {Header}
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '16px 20px 40px' }}>
        <div style={{ background: meta.bg, borderRadius: 20, padding: 28, textAlign: 'center', marginBottom: 12 }}>
          <div style={{ width: 72, height: 72, borderRadius: 36, background: `${meta.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <meta.icon size={30} color={meta.color} />
          </div>
          <p style={{ fontSize: 40, fontWeight: 900, color: meta.color, letterSpacing: '-1px', marginBottom: 6 }}>{meta.isCredit ? '+' : '-'}{formatPaise(t.amount_paise)}</p>
          <p style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{meta.label}</p>
          <p style={{ fontSize: 13, color: '#64748b', marginBottom: 10 }}>{formatDate(t.created_at)}</p>
          <span style={{ background: `${meta.color}18`, color: meta.color, fontSize: 12, fontWeight: 700, padding: '5px 14px', borderRadius: 20 }}>{meta.category}</span>
        </div>

        <Card icon={Info} title="Transaction Info">
          <InfoRow label="Transaction ID" value={t.id.toUpperCase().slice(0, 8)} />
          <Divider />
          <InfoRow label="Type" value={t.type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} />
          <Divider />
          <InfoRow label="Category" value={meta.category} />
          <Divider />
          <InfoRow label="Description" value={t.description ?? 'No description'} />
          {t.reference_id && (<><Divider /><InfoRow label="Reference ID" value={t.reference_id.slice(0, 12).toUpperCase()} /></>)}
          {t.reference_type && (<><Divider /><InfoRow label="Reference Type" value={t.reference_type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} /></>)}
        </Card>

        <Card icon={Calendar} title="Date & Time">
          <InfoRow label="Date" value={formatDate(t.created_at)} />
          <Divider />
          <InfoRow label="Time" value={formatTime(t.created_at)} />
          <Divider />
          <InfoRow label="Full Timestamp" value={formatDateTime(t.created_at)} />
        </Card>

        <Card icon={Wallet} title="Available Balance">
          <InfoRow label="Balance Before" value={formatPaise(balanceBefore)} />
          <Divider />
          <InfoRow label={meta.isCredit ? 'Amount Added' : 'Amount'} value={`${meta.isCredit ? '+' : '-'}${formatPaise(t.amount_paise)}`} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: meta.bg, borderRadius: 12, padding: '14px 12px', marginTop: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Balance After Transaction</span>
            <span style={{ fontSize: 18, fontWeight: 900, color: meta.color }}>{formatPaise(t.balance_after_paise)}</span>
          </div>
        </Card>

        <Card icon={ShieldCheck} title="Status">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0' }}>
            <span style={{ width: 8, height: 8, borderRadius: 4, background: '#16a34a' }} />
            <span style={{ fontSize: 14, fontWeight: 700, color: '#16a34a' }}>Completed</span>
            <span style={{ fontSize: 12, color: '#64748b' }}>· Transaction processed successfully</span>
          </div>
          <Divider />
          <InfoRow label="Processed By" value="MLock Payment System" />
          <Divider />
          <InfoRow label="Wallet ID" value={t.wallet_id.toUpperCase().slice(0, 8)} />
        </Card>
      </div>
    </div>
  );
}
