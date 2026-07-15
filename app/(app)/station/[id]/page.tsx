'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin, Sun, ShieldCheck, Phone, Grid3x3, ChevronRight, ChevronDown, ChevronUp, Lock, Video, Home, Clock, Accessibility } from 'lucide-react';
import { LockerPickerSheet } from '@/components/booking/LockerPickerSheet';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';

interface StationAmenity {
  code: string;
  display_name: string;
}

interface StationDetail {
  id: string;
  name: string;
  address_line1: string;
  address_line2: string | null;
  area: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  status: string;
  is_indoor: boolean;
  contact_phone: string | null;
  operating_hours: Record<string, { open: string; close: string }>;
  photos: { id: string; url: string; is_primary: boolean }[];
  amenities: StationAmenity[];
}

interface SizeAvailability {
  size: string;
  displayName: string;
  heightCm: number;
  widthCm: number;
  depthCm: number;
  maxWeightKg: number;
  total: number;
  available: number;
}

interface Availability {
  sizes: SizeAvailability[];
  totalAvailable: number;
  totalLockers: number;
}

interface StationDetailResponse { data: StationDetail }
interface AvailabilityResponse { data: { availability: Availability } }

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_SHORT: Record<string, string> = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed',
  thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};
// Sunday-indexed, matches Date.getDay() directly (0 = Sunday)
const DAYS_BY_JS_INDEX = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const AMENITY_META: Record<string, { label: string; Icon: typeof Video }> = {
  cctv: { label: 'CCTV', Icon: Video },
  covered: { label: 'Covered', Icon: Home },
  '24_hours': { label: '24/7', Icon: Clock },
  accessible: { label: 'Accessible', Icon: Accessibility },
};

// NOTE: assumption, not a verified port of mobile's isOpenNow — uses
// browser local time, not the station's own timezone field. Reasonable
// for IST users but flagged as unverified.
function isOpenNow(hours: Record<string, { open: string; close: string }> | undefined): boolean {
  if (!hours) return false;
  const now = new Date();
  const today = hours[DAYS_BY_JS_INDEX[now.getDay()]];
  if (!today) return false;
  const [openH, openM] = today.open.split(':').map(Number);
  const [closeH, closeM] = today.close.split(':').map(Number);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const openMin = openH * 60 + openM;
  const closeMin = closeH * 60 + closeM;
  if (closeMin < openMin) return nowMin >= openMin || nowMin < closeMin; // overnight wraparound
  return nowMin >= openMin && nowMin < closeMin;
}

export default function StationDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const stationId = params.id;
  const { token, ready } = useAuth();
  const [lockerSheetOpen, setLockerSheetOpen] = useState(false);
  const [hoursExpanded, setHoursExpanded] = useState(false);

  const { data: station, isLoading: loadingStation } = useQuery({
    queryKey: ['station-detail', stationId],
    queryFn: async () => (await api.get<StationDetailResponse>(`/api/v1/stations/${stationId}`, token!)).data,
    enabled: ready && !!token && !!stationId,
  });

  const { data: availability, isLoading: loadingAvailability } = useQuery({
    queryKey: ['station-availability', stationId],
    queryFn: async () => (await api.get<AvailabilityResponse>(`/api/v1/lockers/availability?stationId=${stationId}`, token!)).data.availability,
    enabled: ready && !!token && !!stationId,
    refetchInterval: 30000,
  });

  if (loadingStation) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, background: '#f8fafc' }}>
        <Lock size={32} color="#22c55e" />
        <span style={{ fontSize: 14, color: '#64748b', fontWeight: 600 }}>Loading station...</span>
      </div>
    );
  }

  if (!station) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <span style={{ fontSize: 14, color: '#64748b', fontWeight: 600 }}>Station not found</span>
      </div>
    );
  }

  const isOpen = isOpenNow(station.operating_hours);
  const today = DAYS_BY_JS_INDEX[new Date().getDay()];
  const primaryPhoto = station.photos?.find((p) => p.is_primary) ?? station.photos?.[0];
  const canBook = !!availability && availability.totalAvailable > 0;

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Hero */}
      <div style={{
        position: 'relative', height: 260, overflow: 'hidden',
        background: primaryPhoto
          ? `linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.45)), url(${primaryPhoto.url}) center/cover`
          : 'radial-gradient(circle at 30% 20%, #0f3d1f 0%, #052e16 55%, #041f0f 100%)',
      }}>
        {!primaryPhoto && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: 'rgba(34,197,94,0.12)', border: '1.5px solid rgba(34,197,94,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={28} color="#22c55e" />
            </div>
            <span style={{ color: '#4ade80', fontSize: 13, fontWeight: 700, letterSpacing: '0.02em', opacity: 0.85 }}>MLock Smart Locker Station</span>
          </div>
        )}

        <button
          onClick={() => router.back()}
          style={{ position: 'absolute', top: 20, left: 16, width: 40, height: 40, borderRadius: 20, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
        >
          <ArrowLeft size={20} color="#fff" />
        </button>

        <span style={{ position: 'absolute', bottom: 18, left: 18, display: 'flex', alignItems: 'center', gap: 7, background: isOpen ? '#22c55e' : '#ef4444', color: '#fff', fontSize: 13, fontWeight: 700, padding: '7px 14px', borderRadius: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.25)' }}>
          <span style={{ width: 6, height: 6, borderRadius: 3, background: '#fff' }} />
          {isOpen ? 'Open Now' : 'Closed'}
        </span>
      </div>

      <div style={{ maxWidth: 640, margin: '0 auto', padding: '24px 20px', paddingBottom: 110 }}>
        <p style={{ fontSize: 23, fontWeight: 800, color: '#0f172a', marginBottom: 8, lineHeight: 1.3, letterSpacing: '-0.3px' }}>{station.name}</p>
        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          <MapPin size={14} color="#94a3b8" style={{ marginTop: 2, flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>
            {station.address_line1}{station.area ? `, ${station.area}` : ''}<br />
            {station.city}, {station.state} — {station.pincode}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#fff', border: '1px solid #e2e8f0', fontSize: 12, fontWeight: 600, color: '#64748b', padding: '7px 12px', borderRadius: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <Sun size={13} /> {station.is_indoor ? 'Indoor' : 'Outdoor'}
          </span>
          {station.contact_phone && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#fff', border: '1px solid #e2e8f0', fontSize: 12, fontWeight: 600, color: '#64748b', padding: '7px 12px', borderRadius: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
              <Phone size={13} /> {station.contact_phone}
            </span>
          )}
          {station.amenities?.map((a) => {
            const meta = AMENITY_META[a.code];
            const Icon = meta?.Icon ?? ShieldCheck;
            const label = meta?.label ?? a.display_name;
            return (
              <span key={a.code} style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#fff', border: '1px solid #e2e8f0', fontSize: 12, fontWeight: 600, color: '#64748b', padding: '7px 12px', borderRadius: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                <Icon size={13} /> {label}
              </span>
            );
          })}
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#fff', border: '1px solid #e2e8f0', fontSize: 12, fontWeight: 600, color: '#64748b', padding: '7px 12px', borderRadius: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <ShieldCheck size={13} /> Secure
          </span>
        </div>

        {/* Lockers */}
        <p style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginBottom: 14 }}>Lockers</p>
        <button
          onClick={() => setLockerSheetOpen(true)}
          disabled={loadingAvailability || !canBook}
          className="hover:border-[#cbd5e1] transition-colors"
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 18, padding: 16, marginBottom: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', opacity: (!loadingAvailability && !canBook) ? 0.6 : 1 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 13, background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Grid3x3 size={22} color="#fff" />
            </div>
            <div style={{ textAlign: 'left' }}>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>
                {loadingAvailability ? 'Checking availability...' : availability ? `${availability.totalAvailable} of ${availability.totalLockers} lockers free` : 'View locker layout'}
              </p>
              <p style={{ fontSize: 12, color: '#94a3b8' }}>Tap to see the locker map and pick yours</p>
            </div>
          </div>
          <ChevronRight size={20} color={canBook ? '#0f172a' : '#94a3b8'} style={{ flexShrink: 0 }} />
        </button>
        {availability && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28 }}>
            {availability.sizes.map((sz) => (
              <span
                key={sz.size}
                style={{
                  background: sz.available === 0 ? '#fef2f2' : '#f0fdf4',
                  border: `1px solid ${sz.available === 0 ? '#fecaca' : '#86efac'}`,
                  color: sz.available === 0 ? '#dc2626' : '#16a34a',
                  fontSize: 12, fontWeight: 700, padding: '6px 13px', borderRadius: 20,
                }}
              >
                {sz.displayName}: {sz.available}/{sz.total}
              </span>
            ))}
          </div>
        )}

        {/* Operating hours */}
        <div style={{ background: '#fff', border: '1px solid #f1f5f9', borderRadius: 18, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <button
            onClick={() => setHoursExpanded(!hoursExpanded)}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px', background: 'none', border: 'none' }}
          >
            <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Operating Hours</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {!hoursExpanded && station.operating_hours[today] && (
                <span style={{ fontSize: 12, fontWeight: 600, color: isOpen ? '#16a34a' : '#dc2626' }}>
                  {station.operating_hours[today].open} – {station.operating_hours[today].close}
                </span>
              )}
              {hoursExpanded ? <ChevronUp size={18} color="#94a3b8" /> : <ChevronDown size={18} color="#94a3b8" />}
            </div>
          </button>
          {hoursExpanded && (
            <div style={{ padding: '4px 12px 14px', display: 'flex', flexDirection: 'column', gap: 2 }}>
              {DAYS.map((day) => {
                const hours = station.operating_hours[day];
                const isToday = day === today;
                return (
                  <div key={day} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 12, background: isToday ? '#f8fafc' : 'transparent' }}>
                    <span style={{ width: 40, fontSize: 13, fontWeight: isToday ? 800 : 600, color: isToday ? '#0f172a' : '#64748b' }}>{DAY_SHORT[day]}</span>
                    <span style={{ flex: 1, fontSize: 13, color: isToday ? '#0f172a' : '#94a3b8', fontWeight: isToday ? 600 : 400 }}>
                      {hours ? `${hours.open} – ${hours.close}` : 'Closed'}
                    </span>
                    {isToday && (
                      <span style={{ background: isOpen ? '#f0fdf4' : '#fef2f2', color: isOpen ? '#16a34a' : '#dc2626', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 10 }}>
                        {isOpen ? 'Open' : 'Closed'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Fixed Book Now bar */}
      <div className="bottom-[72px] md:bottom-0 md:pl-[260px]" style={{ position: 'fixed', left: 0, right: 0, background: '#fff', padding: '16px 20px', paddingBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', boxShadow: '0 -4px 16px rgba(0,0,0,0.06)' }}>
        <div>
          <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
            {availability ? `${availability.totalAvailable} lockers available` : 'Checking...'}
          </p>
          <p style={{ fontSize: 12, color: '#94a3b8' }}>Select size to continue</p>
        </div>
        <button
          onClick={() => setLockerSheetOpen(true)}
          disabled={!canBook}
          className="hover:bg-[#1e293b] transition-colors active:scale-[0.98]"
          style={{ display: 'flex', alignItems: 'center', gap: 8, background: canBook ? '#0f172a' : '#94a3b8', color: '#fff', fontWeight: 700, fontSize: 15, padding: '14px 24px', borderRadius: 16, border: 'none', boxShadow: canBook ? '0 4px 14px rgba(15,23,42,0.2)' : 'none' }}
        >
          Book Now <ChevronRight size={16} />
        </button>
      </div>

      <LockerPickerSheet
        open={lockerSheetOpen}
        onOpenChange={setLockerSheetOpen}
        stationName={station.name}
        stationId={station.id}
        token={token}
      />
    </div>
  );
}
