'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MapPin, Lock, Plus, LogOut, Loader2, AlertCircle, ChevronDown, Clock, Wallet, CreditCard } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import { api, ApiError } from '@/lib/api';
import { ActiveBookingMap } from '@/components/bookings/ActiveBookingMap';

interface ActiveBooking {
  id: string; invoice_number: string; status: string;
  scheduled_start: string; scheduled_end: string; actual_start: string | null;
  duration_minutes: number; final_amount_paise: number; payment_gateway: string; station_id: string;
}
interface Station { id: string; name: string; latitude: number; longitude: number }
interface BookingHistoryItem {
  id: string; invoice_number: string; status: string;
  scheduled_start: string; duration_minutes: number; final_amount_paise: number; payment_gateway: string;
}
interface HistoryResponse { data: { bookings: BookingHistoryItem[]; limit: number; offset: number } }

const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '';

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}
interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void;
  theme?: { color?: string };
  modal?: { ondismiss?: () => void };
}
interface RazorpayInstance { open: () => void }
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}
function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) { resolve(); return; }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Razorpay'));
    document.body.appendChild(script);
  });
}

interface OvertimePaymentResponse {
  success: boolean;
  data?: {
    razorpay_order_id?: string;
    overtime_amount_paise?: number;
  };
}
interface BookingStatusResponse { data: { booking: { status: string } } }

const LIMIT = 10;

function statusStyle(status: string) {
  if (status === 'completed') return { bg: '#f0fdf4', color: '#16a34a', label: 'Completed' };
  if (status === 'cancelled') return { bg: '#fef2f2', color: '#dc2626', label: 'Cancelled' };
  if (status === 'expired') return { bg: '#fffbeb', color: '#d97706', label: 'Expired' };
  return { bg: '#eff6ff', color: '#2563eb', label: status };
}
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatPaise(paise: number): string {
  return `₹${(paise / 100).toFixed(0)}`;
}
function formatCountdown(ms: number): { text: string; isOvertime: boolean } {
  const isOvertime = ms < 0;
  const abs = Math.abs(ms);
  const totalSeconds = Math.floor(abs / 1000);
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return { text: `${h}:${m}:${s}`, isOvertime };
}
function useCountdown(endTimeMs: number) {
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return formatCountdown(endTimeMs - nowMs);
}

function OvertimePaymentModal({
  open, overtimeAmountPaise, bookingId, token, onClose, onSuccess,
}: {
  open: boolean;
  overtimeAmountPaise: number;
  bookingId: string;
  token: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pollForCompletion = () => {
    let attempts = 0;
    const maxAttempts = 10;
    const interval = setInterval(async () => {
      attempts++;
      try {
        const res = await api.get<BookingStatusResponse>(`/api/v1/bookings/${bookingId}`, token);
        if (res.data.booking.status === 'completed') {
          clearInterval(interval);
          setProcessing(false);
          onSuccess();
        } else if (attempts >= maxAttempts) {
          clearInterval(interval);
          setProcessing(false);
          onSuccess();
        }
      } catch {
        if (attempts >= maxAttempts) {
          clearInterval(interval);
          setProcessing(false);
          onSuccess();
        }
      }
    }, 2000);
  };

  const handleWalletPay = async () => {
    setError(null);
    setProcessing(true);
    try {
      const res = await api.post<OvertimePaymentResponse>(
        `/api/v1/bookings/${bookingId}/overtime-payment`,
        { payment_method: 'wallet' },
        token
      );
      if (res.success) {
        onSuccess();
      } else {
        setProcessing(false);
        setError('Payment failed. Please try again.');
      }
    } catch (err) {
      setProcessing(false);
      if (err instanceof ApiError && err.status === 402) {
        setError('Insufficient wallet balance. Please pay via card/UPI instead.');
      } else {
        setError(err instanceof ApiError ? err.message : 'Payment failed. Please try again.');
      }
    }
  };

  const handleRazorpayPay = async () => {
    setError(null);
    setProcessing(true);
    try {
      const res = await api.post<OvertimePaymentResponse>(
        `/api/v1/bookings/${bookingId}/overtime-payment`,
        { payment_method: 'razorpay' },
        token
      );
      const orderId = res.data?.razorpay_order_id;
      const amount = res.data?.overtime_amount_paise ?? overtimeAmountPaise;
      if (!orderId) {
        setProcessing(false);
        setError('Payment could not be started. Please try again.');
        return;
      }
      await loadRazorpayScript();
      if (!window.Razorpay) throw new Error('Razorpay failed to load');
      const rzp = new window.Razorpay({
        key: RAZORPAY_KEY_ID,
        amount,
        currency: 'INR',
        name: 'MLock',
        description: 'MLock Overtime Payment',
        order_id: orderId,
        theme: { color: '#dc2626' },
        handler: () => {
          pollForCompletion();
        },
        modal: {
          ondismiss: () => {
            // User cancelled — no error shown, matches mobile's silent-cancel behavior
            setProcessing(false);
          },
        },
      });
      rzp.open();
    } catch (err) {
      setProcessing(false);
      setError(err instanceof ApiError ? err.message : 'Payment failed to start. Please try again.');
    }
  };

  if (!open) return null;

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 100, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
      onClick={processing ? undefined : onClose}
    >
      <div
        style={{ background: '#fff', borderRadius: '24px 24px 0 0', padding: '24px 20px', width: '100%', maxWidth: 480, boxShadow: '0 -8px 30px rgba(0,0,0,0.2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ width: 40, height: 4, background: '#e2e8f0', borderRadius: 2, margin: '0 auto 20px' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: '#fef2f2', border: '1px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Clock size={24} color="#dc2626" />
          </div>
          <div>
            <p style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>Overtime Payment</p>
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>Checkout</p>
          </div>
        </div>

        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 16, padding: 20, textAlign: 'center', marginBottom: 24 }}>
          <p style={{ fontSize: 13, color: '#dc2626', fontWeight: 600, marginBottom: 8 }}>Amount</p>
          <p style={{ fontSize: 40, fontWeight: 900, color: '#dc2626', letterSpacing: '-1px' }}>{formatPaise(overtimeAmountPaise)}</p>
          <p style={{ fontSize: 12, color: '#ef4444', marginTop: 6 }}>Charged for time used beyond your booking</p>
        </div>

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 12, marginBottom: 16 }}>
            <AlertCircle size={14} color="#c2410c" />
            <span style={{ fontSize: 13, color: '#c2410c' }}>{error}</span>
          </div>
        )}

        <p style={{ fontSize: 13, fontWeight: 600, color: '#64748b', marginBottom: 12 }}>Pay with</p>

        <button
          onClick={handleWalletPay}
          disabled={processing}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: '#16a34a', color: '#fff', fontWeight: 700, fontSize: 15, padding: 16, borderRadius: 16, border: 'none', marginBottom: 12, cursor: processing ? 'not-allowed' : 'pointer', opacity: processing ? 0.6 : 1 }}
        >
          {processing ? <Loader2 size={18} className="animate-spin" /> : <Wallet size={18} />} MLock Wallet
        </button>

        <button
          onClick={handleRazorpayPay}
          disabled={processing}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: '#0f172a', color: '#fff', fontWeight: 700, fontSize: 15, padding: 16, borderRadius: 16, border: 'none', cursor: processing ? 'not-allowed' : 'pointer', opacity: processing ? 0.6 : 1 }}
        >
          {processing ? <Loader2 size={18} className="animate-spin" /> : <CreditCard size={18} />} Pay Now
        </button>
      </div>
    </div>
  );
}

function ActiveBookingView({ booking, token }: { booking: ActiveBooking; token: string }) {
  const queryClient = useQueryClient();
  const [overtimeModalOpen, setOvertimeModalOpen] = useState(false);
  const [overtimeAmount, setOvertimeAmount] = useState(0);

  const { data: station } = useQuery({
    queryKey: ['station', booking.station_id],
    queryFn: async () => (await api.get<{ data: Station }>(`/api/v1/stations/${booking.station_id}`, token)).data,
    enabled: !!booking.station_id,
  });

  const endTimeMs = booking.actual_start
    ? new Date(booking.actual_start).getTime() + booking.duration_minutes * 60000
    : new Date(booking.scheduled_end).getTime();
  const { text: timerText, isOvertime } = useCountdown(endTimeMs);

  const handleCheckoutSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['active-booking'] });
    queryClient.invalidateQueries({ queryKey: ['booking-history'] });
  };

  const checkout = useMutation({
    mutationFn: async () => api.post(`/api/v1/bookings/${booking.id}/checkout`, {}, token),
    onSuccess: handleCheckoutSuccess,
    onError: (err: unknown) => {
      if (err instanceof ApiError && err.status === 402) {
        const data = err.data as { error?: { code?: string; data?: { overtime_amount_paise?: number } } } | undefined;
        if (data?.error?.code === 'OVERTIME_PAYMENT_REQUIRED') {
          setOvertimeAmount(data.error.data?.overtime_amount_paise ?? 0);
          setOvertimeModalOpen(true);
          return;
        }
      }
      alert(err instanceof ApiError ? err.message : 'Checkout failed. Please try again.');
    },
  });

  return (
    <div style={{ position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden' }}>
      {station?.latitude && station?.longitude ? (
        <ActiveBookingMap
          stationLat={station.latitude}
          stationLng={station.longitude}
          stationName={station.name}
        />
      ) : (
        <div style={{ width: '100%', height: '100%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 size={20} className="animate-spin" color="#94a3b8" />
        </div>
      )}

      <div style={{ position: 'absolute', left: 16, right: 16, top: 16, zIndex: 10 }}>
        <div style={{ maxWidth: 640, margin: '0 auto', background: '#fff', borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 6, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <MapPin size={14} color="#16a34a" />
          <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{station?.name ?? 'Loading station...'}</span>
        </div>
      </div>

      <div className="bottom-[72px] md:bottom-4" style={{ position: 'absolute', left: 16, right: 16, zIndex: 10 }}>
        <div style={{ maxWidth: 640, margin: '0 auto', background: '#fff', borderRadius: 24, padding: '24px 20px', boxShadow: '0 4px 24px rgba(0,0,0,0.15)' }}>
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: isOvertime ? '#dc2626' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>{isOvertime ? 'Overtime' : 'Time Remaining'}</p>
            <p style={{ fontSize: 48, fontWeight: 900, color: isOvertime ? '#dc2626' : '#0f172a', letterSpacing: '-2px', fontVariantNumeric: 'tabular-nums' }}>{isOvertime ? '+' : ''}{timerText}</p>
            {isOvertime && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: 12, fontWeight: 700, padding: '5px 12px', borderRadius: 20, marginTop: 8 }}>
                <AlertCircle size={13} color="#dc2626" /> Overtime charges apply
              </span>
            )}
          </div>
          <div style={{ height: 1, background: '#f1f5f9', marginBottom: 16 }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            {[['Invoice', booking.invoice_number], ['Amount', `₹${(booking.final_amount_paise / 100).toFixed(0)}`], ['Duration', `${booking.duration_minutes} min`]].map(([label, value]) => (
              <div key={label} style={{ textAlign: 'center', flex: 1 }}>
                <p style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: 4 }}>{label}</p>
                <p style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{value}</p>
              </div>
            ))}
          </div>
          <div style={{ height: 1, background: '#f1f5f9', marginBottom: 20 }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f0fdf4', border: '1px solid #86efac', color: '#15803d', fontSize: 13, fontWeight: 700, padding: '6px 12px', borderRadius: 20 }}>
              <span style={{ width: 7, height: 7, borderRadius: 3.5, background: '#16a34a' }} /> {booking.status === 'active' ? 'Active' : 'Confirmed'}
            </span>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>💳 Paid via {booking.payment_gateway === 'wallet' ? 'Wallet' : 'Razorpay'}</span>
          </div>
          <button
            onClick={() => checkout.mutate()}
            disabled={checkout.isPending}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: checkout.isPending ? '#94a3b8' : '#0f172a', color: '#fff', fontWeight: 700, fontSize: 16, padding: '18px', borderRadius: 16, border: 'none' }}
          >
            {checkout.isPending ? <Loader2 size={20} className="animate-spin" /> : <LogOut size={20} />} Check Out
          </button>
        </div>
      </div>

      <OvertimePaymentModal
        open={overtimeModalOpen}
        overtimeAmountPaise={overtimeAmount}
        bookingId={booking.id}
        token={token}
        onClose={() => setOvertimeModalOpen(false)}
        onSuccess={() => {
          setOvertimeModalOpen(false);
          handleCheckoutSuccess();
        }}
      />
    </div>
  );
}

function NoActiveBookingView({ token }: { token: string }) {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["booking-history"],
    queryFn: async ({ pageParam = 0 }) => (await api.get<HistoryResponse>(`/api/v1/bookings/history?limit=${LIMIT}&offset=${pageParam}`, token)).data,
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const bookings = lastPage?.bookings ?? [];
      const nextOffset = (lastPage?.offset ?? 0) + (lastPage?.limit ?? LIMIT);
      return bookings.length === (lastPage?.limit ?? LIMIT) ? nextOffset : undefined;
    },
  });
  const bookings = data?.pages.flatMap(p => p?.bookings ?? []) ?? [];

  return (
    <div style={{ height: "100vh", background: "#ffffff", display: "flex", flexDirection: "column" }}>
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "20px 20px 0", width: "100%", flexShrink: 0 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", marginBottom: 24 }}>My Bookings</h1>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "32px 20px", marginBottom: 24 }}>
          <Lock size={48} color="#cbd5e1" style={{ marginBottom: 16 }} />
          <p style={{ fontSize: 18, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>No active booking</p>
          <p style={{ fontSize: 13, color: "#94a3b8", marginBottom: 20 }}>Book a locker from the Home tab</p>
          <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: 8, background: "#0f172a", color: "#fff", fontWeight: 700, fontSize: 14, padding: "12px 24px", borderRadius: 14, textDecoration: "none" }}>
            <Plus size={16} /> Book a Locker
          </Link>
        </div>
        <p style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>Past Bookings</p>
      </div>

      <div style={{ flex: 1, overflowY: "auto", maxWidth: 640, margin: "0 auto", padding: "8px 20px 20px", width: "100%" }}>
        {isLoading ? (
          <div style={{ textAlign: "center", padding: 40 }}><Loader2 size={20} className="animate-spin" color="#94a3b8" /></div>
        ) : bookings.length === 0 ? (
          <p style={{ fontSize: 13, color: "#94a3b8", textAlign: "center", padding: "20px 0" }}>No past bookings yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {bookings.map((b) => {
              const s = statusStyle(b.status);
              return (
                <Link key={b.id} href={`/bookings/${b.id}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 0", borderBottom: "1px solid #f1f5f9", textDecoration: "none" }}>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginBottom: 3 }}>{b.invoice_number}</p>
                    <p style={{ fontSize: 12, color: "#64748b", marginBottom: 2 }}>{formatDate(b.scheduled_start)} · {b.duration_minutes} min</p>
                    <p style={{ fontSize: 12, color: "#94a3b8" }}>₹{(b.final_amount_paise / 100).toFixed(0)} · {b.payment_gateway === "wallet" ? "Wallet" : "Razorpay"}</p>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, padding: "5px 12px", borderRadius: 20, background: s.bg, color: s.color }}>{s.label}</span>
                </Link>
              );
            })}
            {hasNextPage && (
              <button onClick={() => fetchNextPage()} disabled={isFetchingNextPage} style={{ width: "100%", padding: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "none", border: "none", fontSize: 12, color: "#94a3b8", fontWeight: 600 }}>
                {isFetchingNextPage ? <Loader2 size={13} className="animate-spin" /> : <ChevronDown size={13} />} Load more
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function BookingsPage() {
  const { token, ready } = useAuth();

  const { data: activeBooking, isLoading, error } = useQuery({
    queryKey: ['active-booking'],
    queryFn: async () => {
      try {
        return (await api.get<{ data: ActiveBooking }>('/api/v1/bookings/active', token!)).data;
      } catch (e: unknown) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
    enabled: ready && !!token,
    refetchInterval: 30000,
  });

  if (!ready || isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={24} className="animate-spin" color="#94a3b8" />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
        <AlertCircle size={24} color="#dc2626" />
        <p style={{ fontSize: 14, color: '#dc2626' }}>Failed to load bookings.</p>
      </div>
    );
  }

  return activeBooking && token
    ? <ActiveBookingView booking={activeBooking} token={token} />
    : <NoActiveBookingView token={token!} />;
}
