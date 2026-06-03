'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';
import {


  ArrowLeft,
  User,
  Phone,
  Mail,
  LogOut,
  Trash2,
  ChevronRight,
  Shield,
  FileText,
  HelpCircle,
  Loader2,
  AlertCircle,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface UserProfile {
  data: {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    profile_photo_url: string | null;
    status: string;
    created_at: string;
  };
}

// ─── Components ──────────────────────────────────────────────────────────────

function MenuRow({
  icon,
  label,
  sublabel,
  onClick,
  danger = false,
  chevron = true,
}: {
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  onClick?: () => void;
  danger?: boolean;
  chevron?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '14px 20px',
        background: 'none',
        border: 'none',
        borderBottom: '1px solid rgba(0,0,0,0.05)',
        cursor: onClick ? 'pointer' : 'default',
        textAlign: 'left',
      }}
    >
      <div style={{
        width: '34px',
        height: '34px',
        borderRadius: '10px',
        background: danger ? 'rgba(239,68,68,0.06)' : 'rgba(107,114,128,0.07)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '13px', fontWeight: 500, color: danger ? '#dc2626' : 'var(--black)', marginBottom: sublabel ? '2px' : 0 }}>
          {label}
        </p>
        {sublabel && (
          <p style={{ fontSize: '11px', color: 'var(--gray)' }}>{sublabel}</p>
        )}
      </div>
      {chevron && onClick && (
        <ChevronRight size={14} color="#9ca3af" style={{ flexShrink: 0 }} />
      )}
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const router = useRouter();
  const { token, userId, ready } = useAuth();

  const [profile, setProfile] = useState<UserProfile['data'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Phone from localStorage as immediate fallback
  const localPhone = typeof window !== 'undefined' ? localStorage.getItem('mlock_phone') : null;

  useEffect(() => {
    if (!ready || !token || !userId) return;
    api.get<UserProfile>('/api/v1/users/profile', token ?? undefined)
      .then(data => setProfile(data.data))
      .catch(() => {
        // Profile service unavailable — show what we have from localStorage
        setProfile(null);
      })
      .finally(() => setLoading(false));
  }, [ready, token, userId]);

  // Also set loading false if auth service is down
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('mlock_token');
    localStorage.removeItem('mlock_uid');
    localStorage.removeItem('mlock_phone');
    router.replace('/auth/signin');
  };

  const displayName = profile?.name ?? 'MLock User';
  const displayPhone = profile?.phone ?? localPhone ?? userId ?? '—';
  const displayEmail = profile?.email ?? null;
  const initials = displayName
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  if (!ready) {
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
          <h1 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--black)' }}>Profile</h1>
        </div>
      </div>

      <div style={{ maxWidth: '560px', margin: '0 auto', padding: '20px' }}>

        {/* Avatar + name card */}
        <div style={{
          background: '#fff',
          borderRadius: '20px',
          border: '1px solid rgba(0,0,0,0.06)',
          padding: '28px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '16px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        }}>
          {/* Avatar */}
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '20px',
            background: 'var(--blue)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            {loading
              ? <Loader2 size={20} color="rgba(255,255,255,0.7)" style={{ animation: 'spin 1s linear infinite' }} />
              : <span style={{ fontSize: '20px', fontWeight: 700, color: '#fff' }}>{initials || <User size={24} color="#fff" />}</span>
            }
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: '17px', fontWeight: 600, color: 'var(--black)', marginBottom: '4px' }}>
              {loading ? '—' : displayName}
            </p>
            <p style={{ fontSize: '13px', color: 'var(--gray)' }}>
              {loading ? '—' : displayPhone}
            </p>
            {displayEmail && (
              <p style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '2px' }}>{displayEmail}</p>
            )}
          </div>
        </div>

        {/* Account details */}
        <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.06)', overflow: 'hidden', marginBottom: '16px' }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <p style={{ fontSize: '11px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Account</p>
          </div>
          <MenuRow
            icon={<Phone size={15} color="#6b7280" />}
            label="Phone number"
            sublabel={loading ? '—' : displayPhone}
            chevron={false}
          />
          <MenuRow
            icon={<Mail size={15} color="#6b7280" />}
            label="Email"
            sublabel={loading ? '—' : (displayEmail ?? 'Not set')}
            chevron={false}
          />
          <MenuRow
            icon={<User size={15} color="#6b7280" />}
            label="Member since"
            sublabel={profile?.created_at
              ? new Date(profile.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
              : '—'
            }
            chevron={false}
          />
        </div>

        {/* Support & legal */}
        <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.06)', overflow: 'hidden', marginBottom: '16px' }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <p style={{ fontSize: '11px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Support & Legal</p>
          </div>
          <MenuRow
            icon={<HelpCircle size={15} color="#6b7280" />}
            label="Help & Support"
            onClick={() => router.push('/support')}
          />
          <MenuRow
            icon={<Shield size={15} color="#6b7280" />}
            label="Privacy Policy"
            onClick={() => window.open('https://mlock.in/privacy', '_blank')}
          />
          <MenuRow
            icon={<FileText size={15} color="#6b7280" />}
            label="Terms of Service"
            onClick={() => window.open('https://mlock.in/terms', '_blank')}
          />
        </div>

        {/* Danger zone */}
        <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.06)', overflow: 'hidden', marginBottom: '24px' }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <p style={{ fontSize: '11px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Account Actions</p>
          </div>
          <MenuRow
            icon={<LogOut size={15} color="#6b7280" />}
            label="Sign Out"
            onClick={() => setShowLogoutConfirm(true)}
          />
          <MenuRow
            icon={<Trash2 size={15} color="#dc2626" />}
            label="Delete Account"
            sublabel="Permanently removes all your data"
            onClick={() => setShowDeleteConfirm(true)}
            danger
          />
        </div>

        {/* App version */}
        <p style={{ textAlign: 'center', fontSize: '11px', color: '#9ca3af' }}>
          MLock v1.0.0 · Made in India 🇮🇳
        </p>
      </div>

      {/* Logout confirm modal */}
      {showLogoutConfirm && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 50,
          display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        }}>
          <div style={{ background: '#fff', borderRadius: '24px 24px 0 0', padding: '28px 24px', width: '100%', maxWidth: '560px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--black)', marginBottom: '8px' }}>Sign out?</h3>
            <p style={{ fontSize: '13px', color: 'var(--gray)', marginBottom: '24px' }}>You will need to sign in again to access your account.</p>
            <button
              onClick={handleLogout}
              style={{ width: '100%', padding: '14px', borderRadius: '14px', background: 'var(--blue)', color: '#fff', border: 'none', fontSize: '14px', fontWeight: 600, cursor: 'pointer', marginBottom: '10px' }}
            >
              Sign Out
            </button>
            <button
              onClick={() => setShowLogoutConfirm(false)}
              style={{ width: '100%', padding: '14px', borderRadius: '14px', background: 'rgba(107,114,128,0.08)', color: 'var(--black)', border: 'none', fontSize: '14px', fontWeight: 500, cursor: 'pointer' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Delete account confirm modal */}
      {showDeleteConfirm && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 50,
          display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        }}>
          <div style={{ background: '#fff', borderRadius: '24px 24px 0 0', padding: '28px 24px', width: '100%', maxWidth: '560px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: 'rgba(239,68,68,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <AlertCircle size={22} color="#dc2626" />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--black)', marginBottom: '8px' }}>Delete account?</h3>
            <p style={{ fontSize: '13px', color: 'var(--gray)', marginBottom: '24px', lineHeight: 1.5 }}>
              This will permanently delete your account and all associated data. This action cannot be undone. Any active bookings will be cancelled.
            </p>
            <button
              onClick={() => {
                setShowDeleteConfirm(false);
                alert('Account deletion is not available in this version. Please contact support@mlock.in');
              }}
              style={{ width: '100%', padding: '14px', borderRadius: '14px', background: '#dc2626', color: '#fff', border: 'none', fontSize: '14px', fontWeight: 600, cursor: 'pointer', marginBottom: '10px' }}
            >
              Delete My Account
            </button>
            <button
              onClick={() => setShowDeleteConfirm(false)}
              style={{ width: '100%', padding: '14px', borderRadius: '14px', background: 'rgba(107,114,128,0.08)', color: 'var(--black)', border: 'none', fontSize: '14px', fontWeight: 500, cursor: 'pointer' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
