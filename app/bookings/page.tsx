'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';
import {


  ArrowLeft,
  Download,
  Package,
  Clock,
  Calendar,
  ChevronDown,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Ban,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Booking {
  id: string;
  invoice_number: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  final_amount_paise: number;
  payment_gateway: string;
  cancellation_reason: string | null;
  cancelled_by: string | null;
  created_at: string;
}

interface BookingsResponse {
  data: {
    bookings: Booking[];
    limit: number;
    offset: number;
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatAmount(paise: number): string {
  return `₹${(paise / 100).toFixed(0)}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function getStatusConfig(status: string) {
  switch (status) {
    case 'confirmed':
    case 'active':
      return {
        label: 'Active',
        bg: 'rgba(16,185,129,0.08)',
        color: '#059669',
        border: 'rgba(16,185,129,0.2)',
        icon: <CheckCircle2 size={11} />,
        accentColor: '#10b981',
      };
    case 'expiring':
      return {
        label: 'Expiring Soon',
        bg: 'rgba(245,158,11,0.08)',
        color: '#d97706',
        border: 'rgba(245,158,11,0.2)',
        icon: <Clock size={11} />,
        accentColor: '#f59e0b',
      };
    case 'completed':
      return {
        label: 'Completed',
        bg: 'rgba(59,130,246,0.08)',
        color: '#2563eb',
        border: 'rgba(59,130,246,0.2)',
        icon: <CheckCircle2 size={11} />,
        accentColor: '#3b82f6',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        bg: 'rgba(239,68,68,0.06)',
        color: '#dc2626',
        border: 'rgba(239,68,68,0.15)',
        icon: <XCircle size={11} />,
        accentColor: '#ef4444',
      };
    case 'payment_failed':
    case 'failed':
      return {
        label: 'Failed',
        bg: 'rgba(249,115,22,0.08)',
        color: '#ea580c',
        border: 'rgba(249,115,22,0.2)',
        icon: <Ban size={11} />,
        accentColor: '#f97316',
      };
    default:
      return {
        label: status,
        bg: 'rgba(107,114,128,0.08)',
        color: '#6b7280',
        border: 'rgba(107,114,128,0.2)',
        icon: <AlertCircle size={11} />,
        accentColor: '#9ca3af',
      };
  }
}

function getPaymentLabel(gateway: string): string {
  switch (gateway) {
    case 'wallet': return 'MLock Wallet';
    case 'razorpay': return 'Razorpay';
    default: return gateway;
  }
}

// ─── Booking Card ─────────────────────────────────────────────────────────────

function BookingCard({
  booking,
  onDownloadReceipt,
  downloadingId,
}: {
  booking: Booking;
  onDownloadReceipt: (id: string) => void;
  downloadingId: string | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const s = getStatusConfig(booking.status);
  const isActive = ['confirmed', 'active', 'expiring'].includes(booking.status);
  const canDownload = ['confirmed', 'active', 'expiring', 'completed'].includes(booking.status);

  return (
    <div style={{
      background: '#fff',
      borderRadius: '16px',
      border: '1px solid rgba(0,0,0,0.06)',
      borderLeft: `3px solid ${s.accentColor}`,
      boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
      overflow: 'hidden',
      marginBottom: '10px',
    }}>
      {/* Collapsed row */}
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          width: '100%',
          textAlign: 'left',
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
        }}
      >
        {/* Icon */}
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          background: isActive ? 'rgba(16,185,129,0.08)' : 'rgba(107,114,128,0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Package size={16} color={isActive ? '#059669' : '#9ca3af'} />
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--black)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {booking.invoice_number}
            </span>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 8px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: 500,
              background: s.bg,
              color: s.color,
              border: `1px solid ${s.border}`,
              flexShrink: 0,
            }}>
              {s.icon}
              {s.label}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '11px', color: 'var(--gray)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
              <Calendar size={10} />
              {formatDate(booking.scheduled_start)}
            </span>
            <span style={{ color: '#d1d5db' }}>·</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
              <Clock size={10} />
              {formatDuration(booking.duration_minutes)}
            </span>
            <span style={{ color: '#d1d5db' }}>·</span>
            <span style={{ fontWeight: 600, color: '#374151' }}>
              {formatAmount(booking.final_amount_paise)}
            </span>
          </div>
        </div>

        {/* Chevron */}
        <ChevronDown
          size={14}
          color="#9ca3af"
          style={{ flexShrink: 0, transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
        />
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div style={{ borderTop: '1px solid rgba(0,0,0,0.05)' }}>

          {/* Time grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <div style={{ padding: '12px 16px', borderRight: '1px solid rgba(0,0,0,0.05)' }}>
              <div style={{ fontSize: '10px', fontWeight: 500, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Check-in</div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--black)' }}>{formatTime(booking.scheduled_start)}</div>
              <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '1px' }}>{formatDate(booking.scheduled_start)}</div>
            </div>
            <div style={{ padding: '12px 16px' }}>
              <div style={{ fontSize: '10px', fontWeight: 500, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Check-out</div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--black)' }}>{formatTime(booking.scheduled_end)}</div>
              <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '1px' }}>{formatDate(booking.scheduled_end)}</div>
            </div>
          </div>

          {/* Details list */}
          <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: 'var(--gray)' }}>Payment method</span>
              <span style={{ fontSize: '12px', fontWeight: 500, color: '#374151' }}>{getPaymentLabel(booking.payment_gateway)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: 'var(--gray)' }}>Amount paid</span>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--black)' }}>{formatAmount(booking.final_amount_paise)}</span>
            </div>

            {booking.cancellation_reason && (
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px',
                padding: '10px 12px',
                background: 'rgba(239,68,68,0.05)',
                borderRadius: '10px',
                border: '1px solid rgba(239,68,68,0.12)',
              }}>
                <XCircle size={12} color="#dc2626" style={{ marginTop: '1px', flexShrink: 0 }} />
                <span style={{ fontSize: '11px', color: '#dc2626' }}>
                  <strong>Cancelled: </strong>{booking.cancellation_reason}
                </span>
              </div>
            )}

            {canDownload && (
              <button
                onClick={(e) => { e.stopPropagation(); onDownloadReceipt(booking.id); }}
                disabled={downloadingId === booking.id}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '10px',
                  borderRadius: '10px',
                  border: '1px solid rgba(0,0,0,0.1)',
                  background: '#fff',
                  fontSize: '12px',
                  fontWeight: 500,
                  color: '#374151',
                  cursor: 'pointer',
                  opacity: downloadingId === booking.id ? 0.5 : 1,
                }}
              >
                {downloadingId === booking.id
                  ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                  : <Download size={13} />
                }
                Download Receipt
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const LIMIT = 10;

export default function BookingsPage() {
  const router = useRouter();
  const { token, userId, ready } = useAuth();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const fetchBookings = useCallback(
    async (currentOffset: number, append: boolean) => {
      if (!token || !userId) return;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      try {
        const data = await api.get<BookingsResponse>(
          `/api/v1/bookings/history?limit=${LIMIT}&offset=${currentOffset}`,
          token ?? undefined
        );
        const fetched = data.data?.bookings ?? [];
        setBookings((prev) => (append ? [...prev, ...fetched] : fetched));
        setHasMore(fetched.length === LIMIT);
      } catch {
        setError('Failed to load bookings. Please try again.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [token, userId]
  );

  useEffect(() => {
    if (ready && token && userId) {
      fetchBookings(0, false);
    }
  }, [ready, token, userId, fetchBookings]);

  const handleLoadMore = () => {
    const nextOffset = offset + LIMIT;
    setOffset(nextOffset);
    fetchBookings(nextOffset, true);
  };

  const handleDownloadReceipt = async (bookingId: string) => {
    if (!token || !userId) return;
    setDownloadingId(bookingId);
    try {
      const data = await api.get<{ url: string }>(
        `/api/v1/payments/${bookingId}/receipt`,
        token ?? undefined
      );
      if (data.url) window.open(data.url, '_blank');
    } catch {
      alert('Receipt not available for this booking.');
    } finally {
      setDownloadingId(null);
    }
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
          <h1 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--black)', flex: 1 }}>Booking History</h1>
          {bookings.length > 0 && (
            <span style={{ fontSize: '12px', color: 'var(--gray)' }}>{bookings.length} bookings</span>
          )}
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '560px', margin: '0 auto', padding: '20px 20px' }}>

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: '12px', marginBottom: '16px' }}>
            <AlertCircle size={14} color="#dc2626" />
            <span style={{ fontSize: '13px', color: '#dc2626' }}>{error}</span>
          </div>
        )}

        {!error && bookings.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(107,114,128,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Package size={24} color="#9ca3af" />
            </div>
            <p style={{ fontSize: '14px', fontWeight: 500, color: '#6b7280', marginBottom: '4px' }}>No bookings yet</p>
            <p style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '24px' }}>Your booking history will appear here</p>
            <button
              onClick={() => router.push('/booking')}
              style={{ padding: '10px 24px', borderRadius: '12px', background: 'var(--blue)', color: '#fff', border: 'none', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}
            >
              Book a Locker
            </button>
          </div>
        )}

        {bookings.map((booking) => (
          <BookingCard
            key={booking.id}
            booking={booking}
            onDownloadReceipt={handleDownloadReceipt}
            downloadingId={downloadingId}
          />
        ))}

        {hasMore && bookings.length > 0 && (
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
            Load more bookings
          </button>
        )}
      </div>
    </div>
  );
}
