'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Clock, MapPin, Lock, Calendar, Receipt, LogIn, LogOut, CreditCard, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';

interface Booking {
  id: string; invoice_number: string; status: string; station_id: string; locker_id: string;
  scheduled_start: string; scheduled_end: string; actual_start: string | null; actual_end: string | null;
  duration_minutes: number; final_amount_paise: number; amount_paise: number; discount_paise: number;
  payment_gateway: string; wallet_amount_paise: number; created_at: string;
  cancellation_reason: string | null; cancelled_by: string | null;
}
interface BookingEvent {
  id: string; event_type: string; created_at: string; from_status: string | null; to_status: string | null;
  triggered_by: string; metadata: Record<string, unknown> | null;
}
interface BookingDetailResponse { data: { booking: Booking; events: BookingEvent[] } }
interface Station { id: string; name: string; address_line1: string; area: string; city: string }
interface Locker { lockerNumber: string; displayName: string; heightCm: number; widthCm: number; depthCm: number; maxWeightKg: number; physicalPosition: string; status: string }

function formatPaise(paise: number): string { return `₹${(paise / 100).toFixed(0)}`; }
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}
function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60); const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr${h > 1 ? 's' : ''}` : `${h} hr ${m} min`;
}
function statusMeta(status: string) {
  if (status === 'completed') return { color: '#16a34a', bg: '#f0fdf4', label: 'Completed' };
  if (status === 'cancelled') return { color: '#dc2626', bg: '#fef2f2', label: 'Cancelled' };
  if (status === 'active') return { color: '#16a34a', bg: '#f0fdf4', label: 'Active' };
  if (status === 'confirmed') return { color: '#2563eb', bg: '#eff6ff', label: 'Confirmed' };
  if (status === 'expired') return { color: '#d97706', bg: '#fffbeb', label: 'Expired' };
  return { color: '#64748b', bg: '#f8fafc', label: status };
}
function eventMeta(eventType: string): { label: string; color: string; icon: React.ElementType; desc: string } {
  switch (eventType) {
    case 'booking_confirmed': return { label: 'Booking Confirmed', color: '#2563eb', icon: LogIn, desc: 'Locker reserved and booking created successfully' };
    case 'booking_checked_in': return { label: 'Checked In', color: '#16a34a', icon: LogIn, desc: 'User accessed the locker' };
    case 'booking_checked_out': return { label: 'Checked Out', color: '#16a34a', icon: LogOut, desc: 'Booking completed, locker released' };
    case 'booking_cancelled': return { label: 'Booking Cancelled', color: '#dc2626', icon: LogOut, desc: 'Booking was cancelled' };
    case 'booking_expired': return { label: 'Booking Expired', color: '#d97706', icon: Clock, desc: 'Booking duration exceeded without checkout' };
    case 'payment_succeeded': return { label: 'Payment Confirmed', color: '#16a34a', icon: CreditCard, desc: 'Payment received and verified' };
    case 'payment_failed': return { label: 'Payment Failed', color: '#dc2626', icon: CreditCard, desc: 'Payment could not be processed' };
    case 'overtime_payment_succeeded': return { label: 'Overtime Payment Paid', color: '#d97706', icon: Clock, desc: 'Extra charge for time beyond booking' };
    default: return { label: eventType.replace(/_/g, ' '), color: '#64748b', icon: Clock, desc: '' };
  }
}
function eventDetail(event: BookingEvent): string | null {
  const meta = event.metadata;
  if (!meta) return null;
  if (event.event_type === 'payment_succeeded' || event.event_type === 'overtime_payment_succeeded') {
    const amount = meta['amount_paise'] as number | undefined;
    const method = meta['payment_method'] as string | undefined;
    const parts: string[] = [];
    if (amount) parts.push(`Amount: ${formatPaise(amount)}`);
    if (method) parts.push(`Via: ${method === 'wallet' ? 'MLock Wallet' : 'Razorpay'}`);
    return parts.join(' · ') || null;
  }
  if (event.event_type === 'booking_confirmed') {
    const invoice = meta['invoice_number'] as string | undefined;
    return invoice ? `Invoice: ${invoice}` : null;
  }
  return null;
}

function Card({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', borderRadius: 18, padding: 18, marginBottom: 14, border: '1px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <div style={{ width: 24, height: 24, borderRadius: 6, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={13} color="#64748b" />
        </div>
        <span style={{ fontSize: 12, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</span>
      </div>
      {children}
    </div>
  );
}
function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0' }}>
      <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 700, color: highlight ? '#dc2626' : '#0f172a' }}>{value}</span>
    </div>
  );
}
function Divider() { return <div style={{ height: 1, background: '#f1f5f9' }} />; }

export default function BookingDetailPage() {
  const router = useRouter();
  const params = useParams();
  const bookingId = params.id as string;
  const { token, ready } = useAuth();

  const { data, isLoading, error } = useQuery({
    queryKey: ['booking-detail', bookingId],
    queryFn: async () => (await api.get<BookingDetailResponse>(`/api/v1/bookings/${bookingId}`, token!)).data,
    enabled: ready && !!token && !!bookingId,
  });
  const booking = data?.booking;
  const events = data?.events ?? [];

  const { data: station } = useQuery({
    queryKey: ['station-detail', booking?.station_id],
    queryFn: async () => (await api.get<{ data: Station }>(`/api/v1/stations/${booking!.station_id}`, token!)).data,
    enabled: !!booking?.station_id && !!token,
  });

  const { data: locker } = useQuery({
    queryKey: ['locker-detail', booking?.locker_id],
    queryFn: async () => (await api.get<{ data: { locker: Locker } }>(`/api/v1/lockers/${booking!.locker_id}`, token!)).data?.locker,
    enabled: !!booking?.locker_id && !!token,
  });

  if (!ready || isLoading) {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 size={24} className="animate-spin" color="#94a3b8" /></div>;
  }
  if (error || !booking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
        <AlertCircle size={24} color="#dc2626" />
        <p style={{ fontSize: 14, color: '#dc2626' }}>Could not load this booking.</p>
      </div>
    );
  }

  const sm = statusMeta(booking.status);
  const overtimeEvent = events.find(e => e.event_type === 'overtime_payment_succeeded');
  const overtimePaise = (overtimeEvent?.metadata?.['amount_paise'] as number | undefined) ?? 0;
  const totalPaid = booking.final_amount_paise + overtimePaise;
  const actualDurationMinutes = booking.actual_start && booking.actual_end
    ? Math.round((new Date(booking.actual_end).getTime() - new Date(booking.actual_start).getTime()) / 60000)
    : null;

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9' }}>
      <div style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12, position: 'sticky', top: 0, zIndex: 10 }}>
        <button onClick={() => router.back()} style={{ width: 36, height: 36, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ArrowLeft size={20} color="#0f172a" />
        </button>
        <p style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>My Bookings</p>
      </div>

      <div style={{ maxWidth: 640, margin: '0 auto', padding: '16px 20px 40px' }}>
        <div style={{ background: sm.bg, borderRadius: 20, padding: 28, textAlign: 'center', marginBottom: 12 }}>
          <div style={{ width: 72, height: 72, borderRadius: 36, background: `${sm.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <div style={{ width: 48, height: 48, borderRadius: 24, background: sm.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: '#fff', fontSize: 24 }}>✓</span>
            </div>
          </div>
          <p style={{ fontSize: 22, fontWeight: 900, color: sm.color, marginBottom: 8 }}>{sm.label}</p>
          <p style={{ fontSize: 14, color: '#64748b', fontWeight: 700, letterSpacing: '0.02em' }}>{booking.invoice_number}</p>
          <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{formatDate(booking.created_at)}</p>
        </div>

        <Card icon={Clock} title="Activity Timeline">
          {events.length === 0 ? (
            <p style={{ fontSize: 13, color: '#94a3b8', textAlign: 'center', padding: '16px 0' }}>No activity recorded yet</p>
          ) : (
            events.map((event, i) => {
              const meta = eventMeta(event.event_type);
              const detail = eventDetail(event);
              const isLast = i === events.length - 1;
              return (
                <div key={event.id} style={{ display: 'flex', gap: 12 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 28 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 14, background: meta.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <meta.icon size={13} color="#fff" />
                    </div>
                    {!isLast && <div style={{ width: 2, flex: 1, background: '#e2e8f0', marginTop: 4, minHeight: 20 }} />}
                  </div>
                  <div style={{ flex: 1, paddingBottom: isLast ? 4 : 20 }}>
                    <p style={{ fontSize: 14, fontWeight: 800, color: meta.color, marginBottom: 2 }}>{meta.label}</p>
                    <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.4, marginBottom: 6 }}>{meta.desc}</p>
                    {detail && (
                      <div style={{ borderLeft: `2px solid ${meta.color}`, paddingLeft: 8, marginBottom: 6, background: '#f8fafc', borderRadius: 4, padding: 6 }}>
                        <span style={{ fontSize: 11, color: '#475569', fontWeight: 600 }}>{detail}</span>
                      </div>
                    )}
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>{formatDateTime(event.created_at)} · {event.triggered_by.replace(/_/g, ' ')}</span>
                    {event.from_status && event.to_status && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                        <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{event.from_status}</span>
                        <span style={{ fontSize: 10, color: '#94a3b8' }}>→</span>
                        <span style={{ fontSize: 10, color: '#0f172a', fontWeight: 700, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{event.to_status}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </Card>

        {station && (
          <Card icon={MapPin} title="Station">
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <MapPin size={18} color="#16a34a" />
              </div>
              <div>
                <p style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>{station.name}</p>
                <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>{station.address_line1}<br />{station.area}, {station.city}</p>
              </div>
            </div>
          </Card>
        )}

        {locker && (
          <Card icon={Lock} title="Locker">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                ['Locker No.', locker.lockerNumber], ['Size', locker.displayName],
                ['Dimensions', `${locker.heightCm}×${locker.widthCm}×${locker.depthCm} cm`], ['Max Weight', `${locker.maxWeightKg} kg`],
                ['Position', locker.physicalPosition.replace(/-/g, ' ')], ['Status', locker.status],
              ].map(([label, value]) => (
                <div key={label} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                  <p style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.02em' }}>{label}</p>
                  <p style={{ fontSize: 13, fontWeight: 800, color: label === 'Status' && value === 'available' ? '#16a34a' : '#0f172a' }}>{value}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card icon={Calendar} title="My Bookings">
          <InfoRow label="Booking ID" value={booking.id.toUpperCase().slice(0, 8)} />
          <Divider />
          <InfoRow label="Invoice" value={booking.invoice_number} />
          <Divider />
          <InfoRow label="Start" value={formatDateTime(booking.scheduled_start)} />
          <Divider />
          <InfoRow label="End" value={formatDateTime(booking.scheduled_end)} />
          <Divider />
          <InfoRow label="Duration" value={formatDuration(booking.duration_minutes)} />
          {booking.actual_start && (<><Divider /><InfoRow label="Actual Start" value={formatDateTime(booking.actual_start)} /></>)}
          {booking.actual_end && (<><Divider /><InfoRow label="Checked Out At" value={formatDateTime(booking.actual_end)} /></>)}
          {actualDurationMinutes !== null && (<><Divider /><InfoRow label="Actual Duration" value={formatDuration(actualDurationMinutes)} highlight={actualDurationMinutes > booking.duration_minutes} /></>)}
          {booking.cancellation_reason && (<><Divider /><InfoRow label="Cancellation Reason" value={booking.cancellation_reason} /><Divider /><InfoRow label="Cancelled By" value={booking.cancelled_by ?? 'system'} /></>)}
        </Card>

        <Card icon={Receipt} title="Order Summary">
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <span style={{ fontSize: 13, color: '#475569' }}>Locker Booking</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>{formatPaise(booking.amount_paise)}</span>
            </div>
            {booking.discount_paise > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                <span style={{ fontSize: 13, color: '#16a34a' }}>Discount Applied</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#16a34a' }}>-{formatPaise(booking.discount_paise)}</span>
              </div>
            )}
            {overtimePaise > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                <span style={{ fontSize: 13, color: '#d97706' }}>Overtime</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#d97706' }}>+{formatPaise(overtimePaise)}</span>
              </div>
            )}
            <div style={{ height: 1, background: '#e2e8f0', margin: '8px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <span style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Total Paid</span>
              <span style={{ fontSize: 16, fontWeight: 900, color: '#0f172a' }}>{formatPaise(totalPaid)}</span>
            </div>
          </div>
          <InfoRow label="Payment" value={booking.payment_gateway === 'wallet' ? 'MLock Wallet' : 'Razorpay (UPI/Card)'} />
          {booking.wallet_amount_paise > 0 && (<><Divider /><InfoRow label="Wallet Balance Used" value={formatPaise(booking.wallet_amount_paise)} /></>)}
          <Divider />
          <InfoRow label="Transaction Date" value={formatDate(booking.created_at)} />
          <Divider />
          <InfoRow label="Invoice" value={booking.invoice_number} />
        </Card>
      </div>
    </div>
  );
}
