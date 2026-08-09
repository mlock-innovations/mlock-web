'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ArrowLeft, Lock, Clock, Wallet, CreditCard, ShieldCheck, IndianRupee, Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';

const SIZE_COLOR: Record<string, string> = { small: '#2563eb', medium: '#16a34a', large: '#c2410c' };
const RAZORPAY_KEY_ID = 'rzp_test_Sxwunv6dR0TAWD';
const PHONE_MIN_BALANCE_PAISE = 10000; // ₹100

interface WalletBalanceResponse { data: { balance_paise: number; is_locked: boolean } }

interface BookingResponseData {
  booking_id: string;
  invoice_number: string;
  status: string;
  razorpay_order_id: string | null;
  final_amount_paise: number;
}
interface BookingResponse { data: BookingResponseData }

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

function formatPaise(paise: number): string {
  return `₹${(paise / 100).toFixed(0)}`;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return `${h} hr${h > 1 ? 's' : ''}`;
  return `${h}.5 hrs`;
}

function PaymentInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { token, ready } = useAuth();

  const stationId = params.get('stationId') ?? '';
  const lockerId = params.get('lockerId') ?? '';
  const lockerNumber = params.get('lockerNumber') ?? '';
  const size = (params.get('size') ?? 'medium') as 'small' | 'medium' | 'large';
  const displayName = size.charAt(0).toUpperCase() + size.slice(1);
  const minutes = Number(params.get('minutes') ?? 60);
  const amountPaise = Number(params.get('totalPaise') ?? 0);
  const hasPhone = params.get('hasPhone') === 'true';
  const accentColor = SIZE_COLOR[size];

  const [method, setMethod] = useState<'wallet' | 'razorpay'>('wallet');
  const [bookingError, setBookingError] = useState<string | null>(null);

  const { data: wallet } = useQuery({
    queryKey: ['wallet-balance'],
    queryFn: async () => (await api.get<WalletBalanceResponse>('/api/v1/wallet/balance', token!)).data,
    enabled: ready && !!token,
  });

  const balancePaise = wallet?.balance_paise ?? 0;
  const walletSufficient = balancePaise >= amountPaise;
  const walletDebitPaise = method === 'wallet' ? amountPaise : 0;
  const phoneRequiredPaise = hasPhone ? PHONE_MIN_BALANCE_PAISE + walletDebitPaise : 0;
  const phoneSufficient = !hasPhone || balancePaise >= phoneRequiredPaise;

  const { mutate: createBooking, isPending: isBooking } = useMutation({
    mutationFn: async () => {
      const res = await api.post<BookingResponse>('/api/v1/bookings', {
        locker_id: lockerId,
        locker_size: size,
        station_id: stationId,
        scheduled_start: new Date().toISOString(),
        duration_minutes: minutes,
        use_wallet: method === 'wallet',
        coupon_code: null,
        has_phone: hasPhone,
      }, token!);
      return res.data;
    },
    onSuccess: async (data) => {
      if (method === 'wallet') {
        router.push(`/booking/confirmed?bookingId=${data.booking_id}`);
        return;
      }

      if (!data.razorpay_order_id) {
        setBookingError('Payment could not be started. Please try again.');
        return;
      }

      try {
        await loadRazorpayScript();
        if (!window.Razorpay) throw new Error('Razorpay failed to load');

        const rzp = new window.Razorpay({
          key: RAZORPAY_KEY_ID,
          amount: data.final_amount_paise,
          currency: 'INR',
          name: 'MLock',
          description: `MLock Locker Booking — ${displayName}`,
          order_id: data.razorpay_order_id,
          theme: { color: '#0f172a' },
          handler: () => {
            router.push(`/booking/confirmed?bookingId=${data.booking_id}`);
          },
          modal: {
            ondismiss: async () => {
              try {
                await api.post(`/api/v1/bookings/${data.booking_id}/cancel`, {
                  reason: 'Payment cancelled or dismissed by user',
                }, token!);
              } catch (cancelErr) {
                if (cancelErr instanceof Error === false || !(cancelErr as { status?: number })?.status || (cancelErr as { status?: number }).status !== 409) {
                  console.error('Failed to cancel booking after payment dismiss:', cancelErr);
                }
              }
              setBookingError('Payment was cancelled. Your booking has been released.');
            },
          },
        });
        rzp.open();
      } catch {
        setBookingError('Payment failed to start. Please try again.');
      }
    },
    onError: () => {
      setBookingError('Booking failed. Please try again.');
    },
  });

  const handlePay = () => {
    setBookingError(null);
    if (method === 'wallet' && !walletSufficient) {
      setBookingError(`Your wallet has ${formatPaise(balancePaise)}. You need ${formatPaise(amountPaise)}.`);
      return;
    }
    if (hasPhone && !phoneSufficient) {
      setBookingError(`You need ${formatPaise(phoneRequiredPaise)} in your wallet to store a phone.`);
      return;
    }
    createBooking();
  };

  const processing = isBooking;

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <div style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12, position: 'sticky', top: 0, zIndex: 10 }}>
        <button onClick={() => router.back()} style={{ width: 36, height: 36, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ArrowLeft size={20} color="#0f172a" />
        </button>
        <p style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Payment</p>
      </div>

      <div style={{ maxWidth: 640, margin: '0 auto', padding: '20px', paddingBottom: 110 }}>
        <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>Order Summary</p>
        <div style={{ background: '#fff', borderRadius: 18, padding: 4, border: '1px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', marginBottom: 24 }}>
          {[
            { icon: Lock, bg: accentColor, label: 'Locker', value: `${lockerNumber} · ${displayName}` },
            { icon: Clock, bg: '#475569', label: 'Duration', value: formatDuration(minutes) },
            { icon: IndianRupee, bg: '#0f172a', label: 'Amount', value: formatPaise(amountPaise), big: true },
          ].map((row, i) => (
            <div key={row.label}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: row.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <row.icon size={16} color="#fff" />
                </div>
                <div>
                  <p style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500, marginBottom: 2 }}>{row.label}</p>
                  <p style={{ fontSize: row.big ? 20 : 14, fontWeight: row.big ? 900 : 700, color: row.big ? accentColor : '#0f172a' }}>{row.value}</p>
                </div>
              </div>
              {i < 2 && <div style={{ height: 1, background: '#f8fafc', margin: '0 14px' }} />}
            </div>
          ))}
        </div>

        <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>Use Wallet Balance</p>
        <button
          onClick={() => setMethod('wallet')}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: method === 'wallet' ? '#f0fdf4' : '#fff', border: `1.5px solid ${method === 'wallet' ? '#22c55e' : '#e2e8f0'}`, borderRadius: 16, padding: 16, marginBottom: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={22} color="#16a34a" />
            </div>
            <div style={{ textAlign: 'left' }}>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>MLock Wallet</p>
              <p style={{ fontSize: 12, fontWeight: 600, color: walletSufficient ? '#16a34a' : '#dc2626', marginTop: 2 }}>
                Balance: {formatPaise(balancePaise)}{!walletSufficient && ` (Short by ${formatPaise(amountPaise - balancePaise)})`}
              </p>
            </div>
          </div>
          <div style={{ width: 20, height: 20, borderRadius: 10, border: `2px solid ${method === 'wallet' ? '#22c55e' : '#e2e8f0'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {method === 'wallet' && <div style={{ width: 10, height: 10, borderRadius: 5, background: '#22c55e' }} />}
          </div>
        </button>

        <button
          onClick={() => setMethod('razorpay')}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: method === 'razorpay' ? '#f0fdf4' : '#fff', border: `1.5px solid ${method === 'razorpay' ? '#22c55e' : '#e2e8f0'}`, borderRadius: 16, padding: 16, marginBottom: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CreditCard size={22} color="#c2410c" />
            </div>
            <div style={{ textAlign: 'left' }}>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Pay Now</p>
              <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>Powered by Razorpay</p>
            </div>
          </div>
          <div style={{ width: 20, height: 20, borderRadius: 10, border: `2px solid ${method === 'razorpay' ? '#22c55e' : '#e2e8f0'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {method === 'razorpay' && <div style={{ width: 10, height: 10, borderRadius: 5, background: '#22c55e' }} />}
          </div>
        </button>

        {hasPhone && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', background: phoneSufficient ? '#f0fdf4' : '#fef2f2', border: `1px solid ${phoneSufficient ? '#86efac' : '#fecaca'}`, borderRadius: 12, padding: 14, marginBottom: 16 }}>
            <ShieldCheck size={16} color={phoneSufficient ? '#16a34a' : '#dc2626'} style={{ flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 12, color: phoneSufficient ? '#15803d' : '#dc2626', lineHeight: 1.5 }}>
              {phoneSufficient
                ? `Phone storage requirement met (min. ${formatPaise(phoneRequiredPaise)} in wallet).`
                : `You need ${formatPaise(phoneRequiredPaise)} in your wallet to store a phone.`}
            </span>
          </div>
        )}

        {bookingError && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 14, marginBottom: 16 }}>
            <ShieldCheck size={15} color="#dc2626" style={{ flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 12, color: '#dc2626', lineHeight: 1.5 }}>{bookingError}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 12, padding: 14 }}>
          <ShieldCheck size={15} color="#16a34a" style={{ flexShrink: 0, marginTop: 1 }} />
          <span style={{ fontSize: 12, color: '#15803d', lineHeight: 1.5 }}>
            {processing ? 'Processing...' : 'Your payment is secured with 256-bit encryption.'}
          </span>
        </div>
      </div>

      <div className="bottom-[72px] md:bottom-0 md:pl-[260px]" style={{ position: 'fixed', left: 0, right: 0, background: '#fff', padding: '16px 20px', paddingBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', boxShadow: '0 -4px 16px rgba(0,0,0,0.06)' }}>
        <div>
          <p style={{ fontSize: 22, fontWeight: 900, color: '#0f172a' }}>{formatPaise(amountPaise)}</p>
          <p style={{ fontSize: 12, color: '#94a3b8' }}>Order Summary</p>
        </div>
        <button
          onClick={handlePay}
          disabled={processing}
          className="hover:bg-[#1e293b] transition-colors active:scale-[0.98]"
          style={{ display: 'flex', alignItems: 'center', gap: 8, background: processing ? '#94a3b8' : '#0f172a', color: '#fff', fontWeight: 700, fontSize: 15, padding: '14px 24px', borderRadius: 16, border: 'none' }}
        >
          {processing ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
          {processing ? 'Processing...' : `Pay ${formatPaise(amountPaise)}`}
        </button>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
      <PaymentInner />
    </Suspense>
  );
}
