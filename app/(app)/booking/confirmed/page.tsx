'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Check, Clock, Flag, Hourglass, Wallet, IndianRupee, Receipt, Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';

// Confirmed against mlock-mobile's BookingConfirmedScreen.tsx Booking interface
interface Booking {
  id: string;
  invoice_number: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  final_amount_paise: number;
  payment_gateway: string;
}
interface BookingResponse { data: { booking: Booking } }

function formatPaise(paise: number): string {
  return `₹${(paise / 100).toFixed(0)}`;
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr${h > 1 ? 's' : ''}` : `${h} hr ${m} min`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}

// payment_gateway from the backend is likely 'wallet' or 'razorpay' — not
// fully confirmed against every possible value, so this falls back to
// showing the raw value if it doesn't match a known case, rather than
// silently mislabeling an unexpected gateway.
function formatGateway(gateway: string): string {
  if (gateway === 'wallet') return 'MLock Wallet';
  if (gateway === 'razorpay') return 'Razorpay';
  return gateway;
}

function Row({ icon: Icon, label, value, highlight }: { icon: React.ElementType; label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon size={16} color="#64748b" />
        <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>{label}</span>
      </div>
      <span style={{ fontSize: highlight ? 16 : 13, fontWeight: highlight ? 800 : 700, color: highlight ? '#16a34a' : '#0f172a' }}>{value}</span>
    </div>
  );
}

function BookingConfirmedInner() {
  const params = useSearchParams();
  const { token, ready } = useAuth();
  const bookingId = params.get('bookingId') ?? '';

  const { data: booking, isLoading, isError } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: async () => (await api.get<BookingResponse>(`/api/v1/bookings/${bookingId}`, token!)).data.booking,
    enabled: ready && !!token && !!bookingId,
  });

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, background: '#f0fdf4' }}>
        <Loader2 size={28} color="#16a34a" className="animate-spin" />
        <span style={{ fontSize: 14, color: '#64748b', fontWeight: 600 }}>Confirming your booking...</span>
      </div>
    );
  }

  if (isError || !booking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, background: '#f8fafc', padding: 20 }}>
        <span style={{ fontSize: 14, color: '#dc2626', fontWeight: 600, textAlign: 'center' }}>Could not load booking details.</span>
        <Link href="/bookings" style={{ fontSize: 14, color: '#0f172a', fontWeight: 700, textDecoration: 'underline' }}>Go to Bookings</Link>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0fdf4' }}>
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '72px 20px 40px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 32 }}>
          <div style={{
            width: 96, height: 96, borderRadius: 48, background: '#16a34a',
            display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
            boxShadow: '0 8px 24px rgba(22,163,74,0.35)',
          }}>
            <Check size={48} color="#fff" strokeWidth={3} />
          </div>
          <p style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginBottom: 8, textAlign: 'center' }}>Booking Confirmed!</p>
          <p style={{ fontSize: 15, color: '#64748b', textAlign: 'center', textTransform: 'capitalize' }}>{booking.status}</p>
        </div>

        <div style={{ background: '#fff', borderRadius: 20, padding: 20, marginBottom: 24, border: '1px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Invoice</span>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{booking.invoice_number}</span>
          </div>
          <div style={{ height: 1, background: '#f1f5f9', marginBottom: 16 }} />

          <Row icon={Clock} label="Start" value={formatDateTime(booking.scheduled_start)} />
          <Row icon={Flag} label="End" value={formatDateTime(booking.scheduled_end)} />
          <Row icon={Hourglass} label="Duration" value={formatDuration(booking.duration_minutes)} />
          <Row icon={Wallet} label="Paid via" value={formatGateway(booking.payment_gateway)} />
          <Row icon={IndianRupee} label="Amount" value={formatPaise(booking.final_amount_paise)} highlight />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Link
            href="/bookings"
            className="hover:bg-[#1e293b] transition-colors"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#0f172a', color: '#fff', fontWeight: 700, fontSize: 15, padding: '16px', borderRadius: 14, textDecoration: 'none' }}
          >
            <Receipt size={18} /> View Booking
          </Link>
          <Link
            href="/dashboard"
            className="hover:bg-[#e2e8f0] transition-colors"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: '#0f172a', fontWeight: 600, fontSize: 15, padding: '16px', borderRadius: 14, border: '1.5px solid #e2e8f0', textDecoration: 'none' }}
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function BookingConfirmedPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
      <BookingConfirmedInner />
    </Suspense>
  );
}
