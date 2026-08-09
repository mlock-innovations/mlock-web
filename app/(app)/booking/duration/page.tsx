'use client';

import { Suspense, useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Lock, Clock, Smartphone, Info, ArrowRight, Loader2, Moon } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';

const SIZE_COLOR: Record<string, string> = { small: '#2563eb', medium: '#16a34a', large: '#c2410c' };
const QUICK_PICKS = [60, 120, 240, 480];

interface PriceEstimate {
  locker_size: string;
  duration_minutes: number;
  base_amount_paise: number;
  subtotal_paise: number;
  coupon_discount_paise: number;
  total_paise: number;
}
interface EstimateResponse { data: PriceEstimate }

interface StationHoursOnly {
  name: string;
  operating_hours: Record<string, { open: string; close: string }>;
}
interface StationHoursResponse { data: StationHoursOnly }

const DAYS_BY_JS_INDEX = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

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

function getMaxMinutesUntilClose(hours: Record<string, { open: string; close: string }> | undefined): number {
  if (!hours) return 1440;
  const now = new Date();
  const today = hours[DAYS_BY_JS_INDEX[now.getDay()]];
  if (!today) return 0;
  const [closeH, closeM] = today.close.split(':').map(Number);
  const closeMins = closeH * 60 + closeM;
  const currentMins = now.getHours() * 60 + now.getMinutes();
  if (closeMins === 23 * 60 + 59) return 1440;
  const remainingMins = closeMins - currentMins;
  return Math.max(0, remainingMins);
}

function generateDurationOptions(maxMinutes: number): number[] {
  const options: number[] = [];
  for (let m = 30; m <= maxMinutes; m += 30) options.push(m);
  return options;
}

function DurationPricingInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { token, ready } = useAuth();

  const stationId = params.get('stationId') ?? '';
  const lockerId = params.get('lockerId') ?? '';
  const lockerNumber = params.get('lockerNumber') ?? '';
  const size = (params.get('size') ?? 'medium') as 'small' | 'medium' | 'large';
  const displayName = size.charAt(0).toUpperCase() + size.slice(1);
  const accentColor = SIZE_COLOR[size];

  const { data: station, isLoading: loadingStation } = useQuery({
    queryKey: ['station-hours', stationId],
    queryFn: async () => (await api.get<StationHoursResponse>(`/api/v1/stations/${stationId}`, token!)).data,
    enabled: ready && !!token && !!stationId,
  });

  const maxMinutes = getMaxMinutesUntilClose(station?.operating_hours);
  const durationOptions = useMemo(() => generateDurationOptions(maxMinutes), [maxMinutes]);
  const defaultDuration = durationOptions.includes(60) ? 60 : (durationOptions[0] ?? 30);

  // Two-state split, matching mobile exactly: sliderMinutes updates live
  // as the thumb moves (visual only, no API call). minutes is the
  // COMMITTED value — only updates on release (mouseup/touchend) or a
  // quick-pick click — and is the only thing the price query depends on.
  // Without this split, dragging fires a fresh estimate call per pixel.
  const [sliderMinutes, setSliderMinutes] = useState(defaultDuration);
  const [minutes, setMinutes] = useState(defaultDuration);
  const [hasPhone, setHasPhone] = useState(false);

  useEffect(() => {
    if (!station) return;
    if (!durationOptions.includes(minutes)) {
      const corrected = durationOptions.includes(60) ? 60 : (durationOptions[0] ?? 30);
      setMinutes(corrected);
      setSliderMinutes(corrected);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station, durationOptions]);

  const { data: estimate, isLoading: loadingEstimate, isError: estimateError } = useQuery({
    queryKey: ['estimate', stationId, size, minutes],
    queryFn: async () => (await api.get<EstimateResponse>(
      `/api/v1/bookings/estimate?locker_size=${size}&station_id=${stationId}&duration_minutes=${minutes}`, token!
    )).data,
    enabled: ready && !!token && !!stationId && durationOptions.length > 0,
    staleTime: 0,
  });

  const endTime = new Date(Date.now() + sliderMinutes * 60000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  const filteredQuickPicks = QUICK_PICKS.filter((m) => durationOptions.includes(m));

  const commitSlider = () => setMinutes(sliderMinutes);

  const handleProceed = () => {
    if (!estimate) return;
    router.push(
      `/booking/payment?stationId=${stationId}&lockerId=${lockerId}&lockerNumber=${lockerNumber}&size=${size}&minutes=${minutes}&totalPaise=${estimate.total_paise}&hasPhone=${hasPhone}`
    );
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <div style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12, position: 'sticky', top: 0, zIndex: 10 }}>
        <button onClick={() => router.back()} style={{ width: 36, height: 36, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ArrowLeft size={20} color="#0f172a" />
        </button>
        <p style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Proceed</p>
      </div>

      <div style={{ maxWidth: 640, margin: '0 auto', padding: '20px', paddingBottom: 110 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#fff', borderRadius: 18, padding: 16, marginBottom: 24, border: '1px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: accentColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Lock size={20} color="#fff" />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>Locker {lockerNumber}</p>
            <p style={{ fontSize: 12, fontWeight: 600, color: accentColor, marginTop: 2 }}>{displayName}</p>
          </div>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, border: `1px solid ${accentColor}`, background: `${accentColor}15`, color: accentColor, fontSize: 11, fontWeight: 700, padding: '5px 10px', borderRadius: 20 }}>
            <span style={{ width: 6, height: 6, borderRadius: 3, background: accentColor }} /> Available
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Select Duration</p>
          {maxMinutes < 1440 && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, background: '#fef9c3', color: '#854d0e', fontSize: 11, fontWeight: 700, padding: '4px 8px', borderRadius: 12 }}>
              <Clock size={11} /> Closes in {Math.floor(maxMinutes / 60)}h {maxMinutes % 60 > 0 ? `${maxMinutes % 60}m` : ''}
            </span>
          )}
        </div>

        {!loadingStation && durationOptions.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 18, padding: 20, marginBottom: 20 }}>
            <Moon size={20} color="#64748b" />
            <span style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Station is closing soon. No booking slots available.</span>
          </div>
        ) : (
          <div style={{ background: '#fff', borderRadius: 18, padding: 18, border: '1px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
              <span style={{ fontSize: 32, fontWeight: 900, color: accentColor, letterSpacing: '-1px' }}>{formatDuration(sliderMinutes)}</span>
              <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>Until {endTime}</span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(durationOptions.length - 1, 0)}
              step={1}
              value={Math.max(durationOptions.indexOf(sliderMinutes), 0)}
              onChange={(e) => {
                const mins = durationOptions[Number(e.target.value)];
                if (mins) setSliderMinutes(mins);
              }}
              onMouseUp={commitSlider}
              onTouchEnd={commitSlider}
              onKeyUp={commitSlider}
              style={{ width: '100%', accentColor, marginBottom: 4 }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>30 min</span>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>{formatDuration(durationOptions[durationOptions.length - 1] ?? 30)}</span>
            </div>
            {filteredQuickPicks.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {filteredQuickPicks.map((m) => (
                  <button
                    key={m}
                    onClick={() => { setSliderMinutes(m); setMinutes(m); }}
                    style={{ padding: '7px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600, border: `1.5px solid ${minutes === m ? accentColor : '#e2e8f0'}`, background: minutes === m ? accentColor : '#f8fafc', color: minutes === m ? '#fff' : '#64748b' }}
                  >
                    {formatDuration(m)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff', borderRadius: 18, padding: 16, border: '1px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Smartphone size={20} color="#2563eb" />
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Storing a phone?</p>
              <p style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Requires min. ₹100 wallet balance</p>
            </div>
          </div>
          <button
            onClick={() => setHasPhone(!hasPhone)}
            style={{ width: 44, height: 26, borderRadius: 13, background: hasPhone ? '#2563eb' : '#e2e8f0', border: 'none', position: 'relative', flexShrink: 0, transition: 'background 0.15s' }}
          >
            <span style={{ position: 'absolute', top: 3, left: hasPhone ? 21 : 3, width: 20, height: 20, borderRadius: 10, background: '#fff', transition: 'left 0.15s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
          </button>
        </div>

        <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>Order Summary</p>
        <div style={{ background: '#fff', borderRadius: 18, padding: 18, border: '1px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', marginBottom: 20 }}>
          {loadingEstimate ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '20px 0' }}>
              <Loader2 size={16} color="#94a3b8" className="animate-spin" />
              <span style={{ fontSize: 13, color: '#94a3b8' }}>Calculating price...</span>
            </div>
          ) : estimateError || !estimate ? (
            <div style={{ textAlign: 'center', padding: '20px 0', fontSize: 13, color: '#dc2626', fontWeight: 600 }}>
              {durationOptions.length === 0 ? 'No slots available.' : 'Could not calculate price. Try a different duration.'}
            </div>
          ) : (
            <>
              {[
                ['Locker size', displayName],
                ['Duration', formatDuration(minutes)],
                ['Base amount', formatPaise(estimate.base_amount_paise)],
                ...(estimate.coupon_discount_paise > 0 ? [['Discount', `-${formatPaise(estimate.coupon_discount_paise)}`]] : []),
              ].map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0' }}>
                  <span style={{ fontSize: 14, color: '#64748b' }}>{label}</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#0f172a' }}>{value}</span>
                </div>
              ))}
              <div style={{ height: 1, background: '#f1f5f9', margin: '6px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6 }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Pay Now</span>
                <span style={{ fontSize: 24, fontWeight: 900, color: accentColor }}>{formatPaise(estimate.total_paise)}</span>
              </div>
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
          <Info size={16} color="#64748b" style={{ flexShrink: 0, marginTop: 1 }} />
          <span style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>You can extend your booking later if needed. The locker releases automatically when time expires.</span>
        </div>
      </div>

      <div className="bottom-[72px] md:bottom-0 md:pl-[260px]" style={{ position: 'fixed', left: 0, right: 0, background: '#fff', padding: '16px 20px', paddingBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', boxShadow: '0 -4px 16px rgba(0,0,0,0.06)' }}>
        <div>
          <p style={{ fontSize: 24, fontWeight: 900, color: accentColor }}>{estimate ? formatPaise(estimate.total_paise) : '—'}</p>
          <p style={{ fontSize: 12, color: '#94a3b8' }}>for {formatDuration(minutes)}</p>
        </div>
        <button
          onClick={handleProceed}
          disabled={!estimate}
          className="hover:bg-[#1e293b] transition-colors active:scale-[0.98]"
          style={{ display: 'flex', alignItems: 'center', gap: 8, background: estimate ? '#0f172a' : '#94a3b8', color: '#fff', fontWeight: 700, fontSize: 15, padding: '14px 24px', borderRadius: 16, border: 'none' }}
        >
          Proceed <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

export default function DurationPricingPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
      <DurationPricingInner />
    </Suspense>
  );
}
