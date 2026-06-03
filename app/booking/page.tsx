'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';
import { Navbar } from '@/components/layout/Navbar';

// ── Types ──────────────────────────────────────────────────────────────────

interface Station {
  id: string;
  name: string;
  address_line1: string;
  area: string;
  city: string;
  availability?: {
    small: { total: number; available: number };
    medium: { total: number; available: number };
    large: { total: number; available: number };
  };
}

interface PriceEstimate {
  amount: number;
  breakdown: { base: number; tax: number };
}

type BookingSize = 'small' | 'medium' | 'large';
type PaymentMethod = 'upi' | 'card' | 'wallet';
type Step = 'station' | 'size' | 'duration' | 'payment' | 'confirmed';

const SIZE_INFO = {
  small:  { label: 'Small',  dims: '30×30×45 cm', price: 20, icon: '🎒', fits: 'Backpack, handbag, laptop bag' },
  medium: { label: 'Medium', dims: '45×35×55 cm', price: 30, icon: '🧳', fits: 'Cabin luggage, sports bag' },
  large:  { label: 'Large',  dims: '60×45×75 cm', price: 50, icon: '📦', fits: 'Check-in luggage, large suitcase' },
};

// ── Step indicator ─────────────────────────────────────────────────────────

const STEPS: { key: Step; label: string }[] = [
  { key: 'station',   label: 'Station'  },
  { key: 'size',      label: 'Size'     },
  { key: 'duration',  label: 'Duration' },
  { key: 'payment',   label: 'Payment'  },
  { key: 'confirmed', label: 'Done'     },
];

function StepBar({ current }: { current: Step }) {
  const idx = STEPS.findIndex((s) => s.key === current);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0', marginBottom: '40px' }}>
      {STEPS.filter((s) => s.key !== 'confirmed').map((s, i) => {
        const done = i < idx;
        const active = s.key === current;
        return (
          <div key={s.key} style={{ display: 'flex', alignItems: 'center', flex: i < 3 ? 1 : 0 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 600, background: done ? 'var(--blue)' : active ? 'var(--blue)' : 'rgba(0,0,0,0.08)', color: done || active ? '#fff' : 'var(--gray)', transition: 'all 0.2s' }}>
                {done ? '✓' : i + 1}
              </div>
              <span style={{ fontSize: '11px', color: active ? 'var(--blue)' : done ? 'var(--black)' : 'var(--gray)', fontWeight: active ? 600 : 400, whiteSpace: 'nowrap' }}>{s.label}</span>
            </div>
            {i < 3 && <div style={{ flex: 1, height: '2px', background: done ? 'var(--blue)' : 'rgba(0,0,0,0.08)', margin: '0 8px', marginBottom: '18px', transition: 'background 0.3s' }} />}
          </div>
        );
      })}
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────

function BookingPageInner() {
  const { token, ready } = useAuth();
  const _router = useRouter(); // eslint-disable-line @typescript-eslint/no-unused-vars
  const searchParams = useSearchParams();

  const [step, setStep] = useState<Step>('station');
  const [stations, setStations] = useState<Station[]>([]);
  const [stationsLoading, setStationsLoading] = useState(true);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [selectedSize, setSelectedSize] = useState<BookingSize>('medium');
  const [hours, setHours] = useState(2);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [priceEstimate, setPriceEstimate] = useState<PriceEstimate | null>(null);
  const [priceLoading, setPriceLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [bookingResult, setBookingResult] = useState<{ id: string; lockerNumber: string } | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Load stations
  useEffect(() => {
    if (!ready || !token) return;
    const load = async () => {
      try {
        const preselected = searchParams.get('station');
        const res = await api.get<{ success: boolean; data: Station[] }>('/api/v1/stations?status=active&limit=20', token);
        const list = res?.data || [];
        setStations(list);
        if (preselected) {
          const found = list.find((s) => s.id === preselected);
          if (found) { setSelectedStation(found); setStep('size'); }
        }
      } catch {
        setStations([]);
      } finally {
        setStationsLoading(false);
      }
    };
    load();
  }, [ready, token, searchParams]);

  // Fetch price estimate
  const fetchPrice = useCallback(async () => {
    if (!selectedStation || !token) return;
    setPriceLoading(true);
    try {
      const res = await api.post<{ success: boolean; data: PriceEstimate }>(
        '/api/v1/pricing/estimate',
        { station_id: selectedStation.id, size: selectedSize, duration_hours: hours },
        token
      );
      setPriceEstimate(res?.data || null);
    } catch {
      setPriceEstimate({ amount: SIZE_INFO[selectedSize].price * hours * 100, breakdown: { base: SIZE_INFO[selectedSize].price * hours * 100, tax: 0 } });
    } finally {
      setPriceLoading(false);
    }
  }, [selectedStation, selectedSize, hours, token]);

  useEffect(() => {
    if (step === 'payment') fetchPrice();
  }, [step, fetchPrice]);

  const handleConfirmBooking = async () => {
    if (!selectedStation || !token) return;
    setBooking(true);
    setError('');
    try {
      const res = await api.post<{ success: boolean; data: { booking_id: string; locker_number: string } }>(
        '/api/v1/bookings',
        { station_id: selectedStation.id, size: selectedSize, duration_hours: hours, payment_method: paymentMethod },
        token
      );
      if (res?.data) {
        setBookingResult({ id: res.data.booking_id, lockerNumber: res.data.locker_number });
        setStep('confirmed');
      }
    } catch {
      setError('Booking failed. Please try again or contact support.');
    } finally {
      setBooking(false);
    }
  };

  const displayPrice = priceEstimate ? priceEstimate.amount / 100 : SIZE_INFO[selectedSize].price * hours;
  const filteredStations = stations.filter((s) =>
    search === '' ||
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.area?.toLowerCase().includes(search.toLowerCase()) ||
    s.city?.toLowerCase().includes(search.toLowerCase())
  );

  if (!ready) return null;

  return (
    <>
      <Navbar />
      <main style={{ paddingTop: '52px', minHeight: '100vh', background: 'var(--gray-light)' }}>
        <div style={{ maxWidth: '640px', margin: '0 auto', padding: '40px 22px 80px' }}>

          {step !== 'confirmed' && <StepBar current={step} />}

          {/* ── Step 1: Station ── */}
          {step === 'station' && (
            <div>
              <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '28px', color: 'var(--black)', marginBottom: '6px', letterSpacing: '-0.3px' }}>Find a station</h1>
              <p style={{ fontSize: '14px', color: 'var(--gray)', marginBottom: '24px' }}>Choose the MLock station where you want to store your bags.</p>

              <div style={{ position: 'relative', marginBottom: '20px' }}>
                <input
                  type="text"
                  placeholder="Search by station name or area..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ width: '100%', padding: '12px 16px 12px 40px', border: '1px solid rgba(0,0,0,0.1)', borderRadius: '10px', fontSize: '14px', outline: 'none', background: '#fff', fontFamily: 'var(--font-sans)', color: 'var(--black)' }}
                />
                <svg style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)' }} width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="7" cy="7" r="4.5" stroke="#86868b" strokeWidth="1.5"/>
                  <path d="M10.5 10.5L13 13" stroke="#86868b" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>

              {stationsLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--gray)', fontSize: '14px' }}>Loading stations...</div>
              ) : filteredStations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <p style={{ fontSize: '14px', color: 'var(--gray)' }}>No stations found. Try a different search.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {filteredStations.map((s) => {
                    const total = s.availability
                      ? (s.availability.small?.available || 0) + (s.availability.medium?.available || 0) + (s.availability.large?.available || 0)
                      : null;
                    return (
                      <button key={s.id} onClick={() => { setSelectedStation(s); setStep('size'); }}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '14px', cursor: 'pointer', textAlign: 'left', width: '100%', fontFamily: 'var(--font-sans)', transition: 'border-color 0.15s, box-shadow 0.15s' }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(0,113,227,0.3)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)'; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(0,0,0,0.08)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = 'none'; }}
                      >
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--black)', marginBottom: '3px' }}>{s.name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--gray)' }}>{s.address_line1}</div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: '12px' }}>
                          {total !== null ? (
                            <>
                              <div style={{ fontSize: '18px', fontWeight: 700, color: total > 0 ? '#30a46c' : '#e5484d', fontFamily: 'var(--font-serif)' }}>{total}</div>
                              <div style={{ fontSize: '11px', color: 'var(--gray)' }}>free</div>
                            </>
                          ) : (
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <path d="M6 3l5 5-5 5" stroke="#86868b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── Step 2: Size ── */}
          {step === 'size' && selectedStation && (
            <div>
              <button onClick={() => setStep('station')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: 'var(--gray)', marginBottom: '20px', padding: 0, fontFamily: 'var(--font-sans)' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                {selectedStation.name}
              </button>
              <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '28px', color: 'var(--black)', marginBottom: '6px', letterSpacing: '-0.3px' }}>Choose locker size</h1>
              <p style={{ fontSize: '14px', color: 'var(--gray)', marginBottom: '24px' }}>Select the size that fits your belongings.</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                {(Object.keys(SIZE_INFO) as BookingSize[]).map((size) => {
                  const info = SIZE_INFO[size];
                  const avail = selectedStation.availability?.[size];
                  const isSelected = selectedSize === size;
                  const isFull = avail && avail.available === 0;
                  return (
                    <button key={size} onClick={() => !isFull && setSelectedSize(size)} disabled={!!isFull}
                      style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '16px', alignItems: 'center', padding: '18px 20px', background: '#fff', border: `2px solid ${isSelected ? 'var(--blue)' : 'rgba(0,0,0,0.08)'}`, borderRadius: '14px', cursor: isFull ? 'not-allowed' : 'pointer', textAlign: 'left', width: '100%', opacity: isFull ? 0.5 : 1, fontFamily: 'var(--font-sans)', boxShadow: isSelected ? '0 0 0 4px rgba(0,113,227,0.08)' : 'none', transition: 'all 0.15s' }}
                    >
                      <span style={{ fontSize: '28px' }}>{info.icon}</span>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--black)', marginBottom: '2px' }}>{info.label}</div>
                        <div style={{ fontSize: '12px', color: 'var(--gray)' }}>{info.dims} · {info.fits}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '17px', fontWeight: 600, color: 'var(--black)', fontFamily: 'var(--font-serif)' }}>₹{info.price}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gray)' }}>/hour</div>
                        {avail && <div style={{ fontSize: '11px', color: avail.available > 0 ? '#30a46c' : '#e5484d', marginTop: '2px' }}>{avail.available} free</div>}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button onClick={() => setStep('duration')} style={{ width: '100%', padding: '14px', background: 'var(--blue)', color: '#fff', border: 'none', borderRadius: '980px', fontSize: '15px', fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                Continue
              </button>
            </div>
          )}

          {/* ── Step 3: Duration ── */}
          {step === 'duration' && (
            <div>
              <button onClick={() => setStep('size')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: 'var(--gray)', marginBottom: '20px', padding: 0, fontFamily: 'var(--font-sans)' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                Back
              </button>
              <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '28px', color: 'var(--black)', marginBottom: '6px', letterSpacing: '-0.3px' }}>How long?</h1>
              <p style={{ fontSize: '14px', color: 'var(--gray)', marginBottom: '32px' }}>Choose how many hours you need the locker.</p>

              <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '18px', padding: '32px', marginBottom: '24px', textAlign: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '24px', marginBottom: '24px' }}>
                  <button onClick={() => setHours(Math.max(1, hours - 1))}
                    style={{ width: '44px', height: '44px', borderRadius: '50%', border: '1px solid rgba(0,0,0,0.1)', background: '#fff', fontSize: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--black)', fontFamily: 'var(--font-sans)' }}>
                    −
                  </button>
                  <div>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: '56px', color: 'var(--black)', lineHeight: 1, letterSpacing: '-1px' }}>{hours}</div>
                    <div style={{ fontSize: '14px', color: 'var(--gray)', marginTop: '4px' }}>hour{hours > 1 ? 's' : ''}</div>
                  </div>
                  <button onClick={() => setHours(Math.min(24, hours + 1))}
                    style={{ width: '44px', height: '44px', borderRadius: '50%', border: 'none', background: 'var(--blue)', fontSize: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontFamily: 'var(--font-sans)' }}>
                    +
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  {[1, 2, 3, 4, 6, 8, 12, 24].map((h) => (
                    <button key={h} onClick={() => setHours(h)}
                      style={{ padding: '6px 14px', borderRadius: '980px', border: `1px solid ${hours === h ? 'var(--blue)' : 'rgba(0,0,0,0.1)'}`, background: hours === h ? 'rgba(0,113,227,0.08)' : '#fff', color: hours === h ? 'var(--blue)' : 'var(--gray)', fontSize: '13px', fontWeight: hours === h ? 600 : 400, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                      {h}h
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', background: '#fff', borderRadius: '12px', marginBottom: '16px', border: '1px solid rgba(0,0,0,0.06)' }}>
                <span style={{ fontSize: '14px', color: 'var(--gray)' }}>Estimated total</span>
                <span style={{ fontSize: '20px', fontWeight: 600, color: 'var(--black)', fontFamily: 'var(--font-serif)' }}>₹{SIZE_INFO[selectedSize].price * hours}</span>
              </div>

              <button onClick={() => setStep('payment')} style={{ width: '100%', padding: '14px', background: 'var(--blue)', color: '#fff', border: 'none', borderRadius: '980px', fontSize: '15px', fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                Continue to payment
              </button>
            </div>
          )}

          {/* ── Step 4: Payment ── */}
          {step === 'payment' && selectedStation && (
            <div>
              <button onClick={() => setStep('duration')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: 'var(--gray)', marginBottom: '20px', padding: 0, fontFamily: 'var(--font-sans)' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                Back
              </button>
              <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '28px', color: 'var(--black)', marginBottom: '6px', letterSpacing: '-0.3px' }}>Review & pay</h1>
              <p style={{ fontSize: '14px', color: 'var(--gray)', marginBottom: '24px' }}>Confirm your booking details and choose a payment method.</p>

              {/* Summary */}
              <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '16px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--black)', marginBottom: '14px', letterSpacing: '0.02em', textTransform: 'uppercase' }}>Booking summary</h3>
                {[
                  { label: 'Station', value: selectedStation.name },
                  { label: 'Size', value: SIZE_INFO[selectedSize].label },
                  { label: 'Duration', value: `${hours} hour${hours > 1 ? 's' : ''}` },
                  { label: 'Rate', value: `₹${SIZE_INFO[selectedSize].price}/hour` },
                ].map((row) => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
                    <span style={{ fontSize: '13px', color: 'var(--gray)' }}>{row.label}</span>
                    <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--black)' }}>{row.value}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', marginTop: '4px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--black)' }}>Total</span>
                  <span style={{ fontSize: '22px', fontWeight: 700, color: 'var(--black)', fontFamily: 'var(--font-serif)' }}>
                    {priceLoading ? '...' : `₹${displayPrice}`}
                  </span>
                </div>
              </div>

              {/* Payment method */}
              <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '16px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--black)', marginBottom: '14px', letterSpacing: '0.02em', textTransform: 'uppercase' }}>Payment method</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {([
                    { key: 'upi',    label: 'UPI',          sub: 'GPay, PhonePe, Paytm', icon: '📱' },
                    { key: 'card',   label: 'Card',         sub: 'Credit or debit card', icon: '💳' },
                    { key: 'wallet', label: 'MLock Wallet', sub: 'Instant payment',       icon: '👛' },
                  ] as { key: PaymentMethod; label: string; sub: string; icon: string }[]).map((m) => (
                    <button key={m.key} onClick={() => setPaymentMethod(m.key)}
                      style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', background: '#fff', border: `2px solid ${paymentMethod === m.key ? 'var(--blue)' : 'rgba(0,0,0,0.08)'}`, borderRadius: '12px', cursor: 'pointer', textAlign: 'left', width: '100%', fontFamily: 'var(--font-sans)', boxShadow: paymentMethod === m.key ? '0 0 0 3px rgba(0,113,227,0.08)' : 'none', transition: 'all 0.15s' }}>
                      <span style={{ fontSize: '20px' }}>{m.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--black)' }}>{m.label}</div>
                        <div style={{ fontSize: '12px', color: 'var(--gray)' }}>{m.sub}</div>
                      </div>
                      <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: `2px solid ${paymentMethod === m.key ? 'var(--blue)' : 'rgba(0,0,0,0.15)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {paymentMethod === m.key && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--blue)' }} />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div style={{ fontSize: '13px', color: '#e5484d', background: 'rgba(229,72,77,0.06)', padding: '12px 16px', borderRadius: '10px', marginBottom: '16px', lineHeight: 1.5 }}>
                  {error}
                </div>
              )}

              <button onClick={handleConfirmBooking} disabled={booking}
                style={{ width: '100%', padding: '14px', background: booking ? 'rgba(0,113,227,0.6)' : 'var(--blue)', color: '#fff', border: 'none', borderRadius: '980px', fontSize: '15px', fontWeight: 500, cursor: booking ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}>
                {booking ? 'Processing...' : `Pay ₹${displayPrice}`}
              </button>

              <p style={{ fontSize: '12px', color: 'var(--gray)', textAlign: 'center', marginTop: '12px' }}>
                🔒 Secured by Razorpay · Items insured up to ₹10,000
              </p>
            </div>
          )}

          {/* ── Step 5: Confirmed ── */}
          {step === 'confirmed' && bookingResult && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'rgba(48,164,108,0.1)', border: '2px solid #30a46c', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: '32px' }}>
                ✓
              </div>
              <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '32px', color: 'var(--black)', marginBottom: '8px', letterSpacing: '-0.3px' }}>Booking confirmed!</h1>
              <p style={{ fontSize: '15px', color: 'var(--gray)', marginBottom: '32px', lineHeight: 1.6 }}>
                Your locker is reserved. Head to the station and unlock using your QR code.
              </p>

              <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '18px', padding: '28px', marginBottom: '24px', textAlign: 'left' }}>
                {[
                  { label: 'Station', value: selectedStation?.name || '' },
                  { label: 'Locker', value: bookingResult.lockerNumber },
                  { label: 'Size', value: SIZE_INFO[selectedSize].label },
                  { label: 'Duration', value: `${hours} hour${hours > 1 ? 's' : ''}` },
                  { label: 'Booking ID', value: bookingResult.id.slice(0, 8).toUpperCase() },
                ].map((row) => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
                    <span style={{ fontSize: '13px', color: 'var(--gray)' }}>{row.label}</span>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--black)' }}>{row.value}</span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link href={`/booking/${bookingResult.id}/qr`} style={{ display: 'block', textAlign: 'center', background: 'var(--blue)', color: '#fff', fontSize: '15px', fontWeight: 500, padding: '14px', borderRadius: '980px', textDecoration: 'none' }}>
                  Show QR code for kiosk
                </Link>
                <Link href="/dashboard" style={{ display: 'block', textAlign: 'center', background: 'var(--gray-light)', color: 'var(--black)', fontSize: '15px', fontWeight: 500, padding: '14px', borderRadius: '980px', textDecoration: 'none' }}>
                  Go to dashboard
                </Link>
              </div>
            </div>
          )}

        </div>
      </main>
    </>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>}>
      <BookingPageInner />
    </Suspense>
  );
}
