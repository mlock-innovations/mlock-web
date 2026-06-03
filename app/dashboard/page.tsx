'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/landing/Footer';



interface ActiveBooking {
  id: string;
  invoice_number: string;
  locker_id: string;
  station_id: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  final_amount_paise: number;
  payment_gateway: string;
}

interface WalletData {
  balance: number;
}

interface BookingSummary {
  id: string;
  invoice_number: string;
  locker_id: string;
  station_id: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  final_amount_paise: number;
}

function useCountdown(expiresAt: string) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calc = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft('Expired'); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h > 0 ? `${h}h ` : ''}${m}m ${s}s`);
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  return timeLeft;
}

function useWebSocket(token: string | null, onMessage: (data: unknown) => void) {
  useEffect(() => {
    if (!token) return;
    const wsUrl = `ws://localhost:3000/ws?token=${token}`;
    const ws = new WebSocket(wsUrl);
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessage(data);
      } catch {
        // ignore malformed messages
      }
    };
    ws.onerror = () => {
      // silently handle — WebSocket is enhancement only
    };
    return () => {
      ws.close();
    };
  }, [token, onMessage]);
}

function ActiveBookingCard({ booking, token }: { booking: ActiveBooking; token: string }) {
  const timeLeft = useCountdown(booking.scheduled_end);
  const isExpiringSoon = new Date(booking.scheduled_end).getTime() - Date.now() < 30 * 60 * 1000;

  return (
    <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '18px', overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
      {/* Header */}
      <div style={{ background: 'var(--blue)', padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 500, color: 'rgba(255,255,255,0.7)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '4px' }}>Active booking</div>
          <div style={{ fontSize: '17px', fontWeight: 600, color: '#fff' }}>{booking.invoice_number}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', marginBottom: '2px' }}>Locker</div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#fff', letterSpacing: '-0.3px' }}>{booking.status}</div>
        </div>
      </div>

      <div style={{ padding: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <div style={{ padding: '14px 16px', background: 'var(--gray-light)', borderRadius: '12px' }}>
            <div style={{ fontSize: '11px', color: 'var(--gray)', marginBottom: '4px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Size</div>
            <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--black)', textTransform: 'capitalize' }}>{booking.duration_minutes}m</div>
          </div>
          <div style={{ padding: '14px 16px', background: isExpiringSoon ? 'rgba(229,72,77,0.06)' : 'var(--gray-light)', borderRadius: '12px', border: isExpiringSoon ? '1px solid rgba(229,72,77,0.2)' : '1px solid transparent' }}>
            <div style={{ fontSize: '11px', color: isExpiringSoon ? '#e5484d' : 'var(--gray)', marginBottom: '4px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Time left</div>
            <div style={{ fontSize: '16px', fontWeight: 600, color: isExpiringSoon ? '#e5484d' : 'var(--black)', fontVariantNumeric: 'tabular-nums' }}>{timeLeft}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <Link href={`/booking/${booking.id}/qr`} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', background: 'var(--blue)', color: '#fff', borderRadius: '980px', textDecoration: 'none', fontSize: '14px', fontWeight: 500 }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="1" width="6" height="6" rx="1" stroke="white" strokeWidth="1.5"/>
              <rect x="9" y="1" width="6" height="6" rx="1" stroke="white" strokeWidth="1.5"/>
              <rect x="1" y="9" width="6" height="6" rx="1" stroke="white" strokeWidth="1.5"/>
              <rect x="10" y="10" width="2" height="2" fill="white"/>
              <rect x="13" y="10" width="2" height="2" fill="white"/>
              <rect x="10" y="13" width="2" height="2" fill="white"/>
              <rect x="13" y="13" width="2" height="2" fill="white"/>
            </svg>
            Show QR code
          </Link>
          <Link href={`/booking/${booking.id}/extend`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '12px 18px', background: 'var(--gray-light)', color: 'var(--black)', borderRadius: '980px', textDecoration: 'none', fontSize: '14px', fontWeight: 500 }}>
            Extend
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { token, ready } = useAuth();
  const router = useRouter();
  const [activeBooking, setActiveBooking] = useState<ActiveBooking | null>(null);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [recentBookings, setRecentBookings] = useState<BookingSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready || !token) return;

    const load = async () => {
      try {
        const [bookingRes, walletRes, recentRes] = await Promise.allSettled([
          api.get<{ success: boolean; data: ActiveBooking }>('/api/v1/bookings/active', token),
          api.get<{ success: boolean; data: { balance_paise: number } }>('/api/v1/wallet/balance', token),
          api.get<{ success: boolean; data: { bookings: BookingSummary[] } }>('/api/v1/bookings/history?limit=5&offset=0', token),
        ]);

        if (bookingRes.status === 'fulfilled' && bookingRes.value?.data) {
          setActiveBooking(bookingRes.value.data);
        }
        if (walletRes.status === 'fulfilled' && walletRes.value?.data) {
          setWallet({ balance: walletRes.value.data.balance_paise });
        }
        if (recentRes.status === 'fulfilled' && recentRes.value?.data?.bookings) {
          setRecentBookings(recentRes.value.data.bookings.slice(0, 4));
        }
      } catch {
        // silently fail — show empty states
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [ready, token]);

  const handleWsMessage = useCallback((data: unknown) => {
    const msg = data as { type?: string };
    if (
      msg.type === 'booking_status_changed' ||
      msg.type === 'booking_expiry_warning' ||
      msg.type === 'booking_confirmed'
    ) {
      // Refresh active booking on relevant events
      if (!token) return;
      api.get<{ success: boolean; data: ActiveBooking }>('/api/v1/bookings/active', token)
        .then(res => { if (res?.data) setActiveBooking(res.data); })
        .catch(() => {});
    }
  }, [token]);

  useWebSocket(token, handleWsMessage);

  const handleSignOut = () => {
    localStorage.removeItem('mlock_token');
    localStorage.removeItem('mlock_uid');
    router.push('/');
  };

  if (!ready || loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--gray-light)' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '32px', height: '32px', border: '3px solid rgba(0,113,227,0.2)', borderTopColor: 'var(--blue)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
          <p style={{ fontSize: '14px', color: 'var(--gray)' }}>Loading your dashboard...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main style={{ paddingTop: '52px', minHeight: '100vh', background: 'var(--gray-light)' }}>

        {/* Header */}
        <div style={{ background: '#fff', borderBottom: '1px solid rgba(0,0,0,0.06)', padding: '28px 0' }}>
          <div style={{ maxWidth: '980px', margin: '0 auto', padding: '0 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '28px', color: 'var(--black)', letterSpacing: '-0.3px', marginBottom: '2px' }}>Your dashboard</h1>
              <p style={{ fontSize: '14px', color: 'var(--gray)' }}>Manage your bookings and wallet</p>
            </div>
            <button onClick={handleSignOut} style={{ fontSize: '13px', color: 'var(--gray)', background: 'none', border: '1px solid rgba(0,0,0,0.1)', padding: '7px 14px', borderRadius: '980px', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
              Sign out
            </button>
          </div>
        </div>

        <div style={{ maxWidth: '980px', margin: '0 auto', padding: '32px 22px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '24px', alignItems: 'start' }}>

            {/* Left */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

              {/* Active booking */}
              {activeBooking ? (
                <ActiveBookingCard booking={activeBooking} token={token!} />
              ) : (
                <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '18px', padding: '40px', textAlign: 'center' }}>
                  <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔒</div>
                  <h2 style={{ fontSize: '17px', fontWeight: 600, color: 'var(--black)', marginBottom: '6px' }}>No active booking</h2>
                  <p style={{ fontSize: '14px', color: 'var(--gray)', marginBottom: '20px' }}>Book a locker and it will appear here with a countdown timer and QR code.</p>
                  <Link href="/booking" style={{ display: 'inline-block', background: 'var(--blue)', color: '#fff', fontSize: '14px', fontWeight: 500, padding: '10px 22px', borderRadius: '980px', textDecoration: 'none' }}>
                    Book a locker
                  </Link>
                </div>
              )}

              {/* Recent bookings */}
              <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '18px', padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--black)' }}>Recent bookings</h2>
                  <Link href="/bookings" style={{ fontSize: '13px', color: 'var(--blue)', textDecoration: 'none' }}>View all</Link>
                </div>

                {recentBookings.length === 0 ? (
                  <p style={{ fontSize: '14px', color: 'var(--gray)', textAlign: 'center', padding: '20px 0' }}>No past bookings yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', background: 'rgba(0,0,0,0.04)', borderRadius: '10px', overflow: 'hidden' }}>
                    {recentBookings.map((b) => (
                      <div key={b.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '12px', alignItems: 'center', padding: '14px 16px', background: '#fff' }}>
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--black)', marginBottom: '2px' }}>{b.invoice_number}</div>
                          <div style={{ fontSize: '12px', color: 'var(--gray)', textTransform: 'capitalize' }}>{b.duration_minutes}m · {new Date(b.scheduled_start).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--black)' }}>₹{(b.final_amount_paise / 100).toFixed(0)}</div>
                          <div style={{ fontSize: '11px', color: b.status === 'completed' ? '#30a46c' : 'var(--gray)', textTransform: 'capitalize' }}>{b.status}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'sticky', top: '72px' }}>

              {/* Wallet */}
              <div style={{ background: 'var(--black)', borderRadius: '18px', padding: '24px' }}>
                <div style={{ fontSize: '11px', fontWeight: 500, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '8px' }}>MLock Wallet</div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '36px', color: '#fff', letterSpacing: '-0.5px', marginBottom: '20px' }}>
                  ₹{wallet ? (wallet.balance / 100).toFixed(0) : '—'}
                </div>
                <Link href="/wallet" style={{ display: 'block', textAlign: 'center', background: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: '13px', fontWeight: 500, padding: '10px', borderRadius: '980px', textDecoration: 'none', border: '1px solid rgba(255,255,255,0.15)' }}>
                  Add money
                </Link>
              </div>

              {/* Quick actions */}
              <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '18px', padding: '20px' }}>
                <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--black)', marginBottom: '14px', letterSpacing: '0.02em' }}>Quick actions</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[
                    { label: 'Book a locker', href: '/booking', icon: '🔒' },
                    { label: 'Booking history', href: '/bookings', icon: '📋' },
                    { label: 'Wallet & payments', href: '/wallet', icon: '💳' },
                    { label: 'AI support', href: '/support', icon: '💬' },
                    { label: 'My profile', href: '/profile', icon: '👤' },
                  ].map((a) => (
                    <Link key={a.href} href={a.href} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', textDecoration: 'none', background: 'var(--gray-light)', transition: 'background 0.15s' }}>
                      <span style={{ fontSize: '16px' }}>{a.icon}</span>
                      <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--black)' }}>{a.label}</span>
                      <svg style={{ marginLeft: 'auto' }} width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M3.5 7h7M7.5 4l3 3-3 3" stroke="#86868b" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
