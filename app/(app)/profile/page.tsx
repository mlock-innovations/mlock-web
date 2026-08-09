'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { signOut } from 'firebase/auth';
import {
  Rocket, Wallet, ShieldCheck, Receipt, Bell, Languages,
  LogOut, ChevronRight, ChevronDown, Loader2, AlertCircle, Lock, X, Check,
} from 'lucide-react';
import { FaInstagram, FaTwitter, FaLinkedin } from 'react-icons/fa';
import { useAuth } from '@/lib/useAuth';
import { api, ApiError } from '@/lib/api';
import { auth } from '@/lib/firebase';

interface UserProfile {
  userId: string;
  phoneNumber: string;
  fullName: string | null;
  email: string | null;
  profilePhotoUrl: string | null;
  isActive: boolean;
  preferredLanguage: string;
}
interface AuthMeResponse { data: { user: UserProfile } }
interface WalletBalanceResponse { data: { balance_paise: number; is_locked: boolean } }

function formatPaise(paise: number): string {
  return `₹${(paise / 100).toFixed(0)}`;
}

function MenuRow({
  icon: Icon, iconBg, iconColor, label, subtitle, danger, href, onClick,
}: {
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  label: string;
  subtitle?: string;
  danger?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const interactive = Boolean(href || onClick);

  const rowStyle: React.CSSProperties = {
    width: '100%', display: 'flex', alignItems: 'center', gap: 14,
    padding: '14px 20px', background: 'none', border: 'none',
    borderBottom: '1px solid #f8fafc', textAlign: 'left',
    cursor: interactive ? 'pointer' : 'default',
  };

  const content = (
    <>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={17} color={iconColor} />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 14, fontWeight: 600, color: danger ? '#dc2626' : '#0f172a' }}>{label}</p>
        {subtitle && <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{subtitle}</p>}
      </div>
      {interactive && <ChevronRight size={15} color={danger ? '#fca5a5' : '#d1d5db'} />}
    </>
  );

  if (href) {
    const isExternalScheme = href.startsWith('tel:') || href.startsWith('mailto:');
    if (isExternalScheme) {
      return (
        <a href={href} style={{ ...rowStyle, textDecoration: 'none' }}>
          {content}
        </a>
      );
    }
    return (
      <Link href={href} style={{ ...rowStyle, textDecoration: 'none' }}>
        {content}
      </Link>
    );
  }

  return (
    <button onClick={onClick} style={rowStyle}>
      {content}
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <p style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
      <div style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>{children}</div>
    </div>
  );
}

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid #f8fafc' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 20px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}
      >
        <span style={{ fontSize: 14, fontWeight: 600, color: '#0f172a' }}>{q}</span>
        <ChevronDown size={16} color="#94a3b8" style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </button>
      {open && (
        <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5, padding: '0 20px 16px' }}>{a}</p>
      )}
    </div>
  );
}

function EditProfileModal({
  open, currentName, currentEmail, token, onClose,
}: {
  open: boolean;
  currentName: string | null;
  currentEmail: string | null;
  token: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(currentName ?? '');
  const [email, setEmail] = useState(currentEmail ?? '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(currentName ?? '');
      setEmail(currentEmail ?? '');
      setError('');
    }
  }, [open, currentName, currentEmail]);

  const mutation = useMutation({
    mutationFn: async (updates: { fullName?: string; email?: string }) =>
      api.patch('/api/v1/users/me', updates, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      onClose();
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'Failed to update profile. Please try again.');
    },
  });

  const handleSave = () => {
    setError('');
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    const updates: { fullName?: string; email?: string } = {};
    if (trimmedName && trimmedName !== currentName) updates.fullName = trimmedName;
    if (trimmedEmail !== (currentEmail ?? '')) updates.email = trimmedEmail || undefined;
    if (Object.keys(updates).length === 0) { onClose(); return; }
    mutation.mutate(updates);
  };

  const handleClose = () => {
    setName(currentName ?? '');
    setEmail(currentEmail ?? '');
    setError('');
    onClose();
  };

  if (!open) return null;

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20 }}
      onClick={handleClose}
    >
      <div
        style={{ background: '#fff', borderRadius: 20, padding: 24, width: '100%', maxWidth: 400 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>Edit Profile</h2>
          <button onClick={handleClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 6, display: 'block' }}>Full Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
          style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 14, marginBottom: 16, outline: 'none', boxSizing: 'border-box' }}
        />

        <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 6, display: 'block' }}>Email</label>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          type="email"
          style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 14, marginBottom: 16, outline: 'none', boxSizing: 'border-box' }}
        />

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, marginBottom: 16 }}>
            <AlertCircle size={14} color="#dc2626" />
            <span style={{ fontSize: 13, color: '#dc2626' }}>{error}</span>
          </div>
        )}

        <button
          onClick={handleSave}
          disabled={mutation.isPending}
          style={{ width: '100%', padding: 14, background: mutation.isPending ? '#94a3b8' : '#0f172a', color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: mutation.isPending ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {mutation.isPending ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { token, ready } = useAuth();
  const [editOpen, setEditOpen] = useState(false);

  const { data: profile, isLoading: loadingProfile, error: profileError } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => (await api.get<AuthMeResponse>('/api/v1/auth/me', token!)).data.user,
    enabled: ready && !!token,
  });

  const { data: wallet, isLoading: loadingWallet, error: walletError } = useQuery({
    queryKey: ['wallet-balance'],
    queryFn: async () => (await api.get<WalletBalanceResponse>('/api/v1/wallet/balance', token!)).data,
    enabled: ready && !!token,
  });

  const handleLogout = async () => {
    if (!window.confirm('Are you sure you want to log out?')) return;
    try {
      await signOut(auth);
    } finally {
      localStorage.removeItem('mlock_token');
      localStorage.removeItem('mlock_uid');
      router.replace('/auth/signin');
    }
  };

  if (!ready || loadingProfile || loadingWallet) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5' }}>
        <Loader2 size={24} color="#94a3b8" className="animate-spin" />
      </div>
    );
  }

  const displayName = profile?.fullName ?? 'MLock User';
  const phoneNumber = profile?.phoneNumber ?? '';
  const email = profile?.email ?? null;
  const isActive = profile?.isActive ?? true;
  const balance = wallet?.balance_paise ?? 0;
  const isLocked = wallet?.is_locked ?? false;

  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <div style={{ background: '#fff', padding: '20px 20px 16px', borderBottom: '1px solid #f1f5f9' }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>Account</h1>
        </div>
      </div>

      <div style={{ maxWidth: 640, margin: '0 auto', padding: '16px 20px' }}>
        {(profileError || walletError) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, marginBottom: 16 }}>
            <AlertCircle size={14} color="#dc2626" />
            <span style={{ fontSize: 13, color: '#dc2626' }}>Couldn&apos;t load some account details. Refresh to try again.</span>
          </div>
        )}

        {isLocked && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 12, marginBottom: 16 }}>
            <Lock size={14} color="#c2410c" />
            <span style={{ fontSize: 13, color: '#c2410c' }}>Your wallet is currently locked. Contact support for details.</span>
          </div>
        )}

        <div style={{ background: '#fff', borderRadius: 16, padding: 20, display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ width: 58, height: 58, borderRadius: 29, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Rocket size={26} color="#d97706" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 17, fontWeight: 800, color: '#0f172a' }}>{displayName}</p>
            <p style={{ fontSize: 13, color: '#64748b' }}>{phoneNumber}</p>
            {email && <p style={{ fontSize: 12, color: '#94a3b8' }}>{email}</p>}
          </div>
          <button
            onClick={() => setEditOpen(true)}
            style={{ background: '#f1f5f9', border: 'none', borderRadius: 20, padding: '7px 16px', fontSize: 13, fontWeight: 700, color: '#0f172a', cursor: 'pointer' }}
          >
            Edit
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <div style={{ flex: 1, background: '#fff', borderRadius: 14, padding: 12, display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={15} color="#16a34a" />
            </div>
            <div>
              <p style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>Wallet</p>
              <p style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{formatPaise(balance)}</p>
            </div>
          </div>
          <div style={{ flex: 1, background: '#fff', borderRadius: 14, padding: 12, display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={15} color="#2563eb" />
            </div>
            <div>
              <p style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>Status</p>
              <p style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{isActive ? 'Active' : 'Suspended'}</p>
            </div>
          </div>
        </div>

        <Section title="My Orders">
          <MenuRow icon={Receipt} iconBg="#f0fdf4" iconColor="#16a34a" label="Booking History" subtitle="View all past and active bookings" href="/bookings" />
          <MenuRow icon={Wallet} iconBg="#eff6ff" iconColor="#2563eb" label="Wallet & Transactions" subtitle="Add money, view transaction history" href="/wallet" />
        </Section>

        <Section title="Preferences">
          <MenuRow icon={Bell} iconBg="#fff7ed" iconColor="#ea580c" label="Notification Preferences" subtitle="Manage alerts and reminders" />
          <MenuRow icon={Languages} iconBg="#f0fdf4" iconColor="#16a34a" label="Language" subtitle="English" />
        </Section>

        <Section title="FAQs">
          <FAQItem q="How do I book a locker?" a="Open the Home tab, find a nearby station, select a locker, choose your duration, and pay via wallet or card." />
          <FAQItem q="What happens if I exceed my booking time?" a="Your booking will enter overtime. You will be charged for the extra time used at the same rate." />
          <FAQItem q="Can I cancel my booking?" a="Yes, you can cancel an active booking from the Bookings tab. Cancellation policy may apply." />
          <FAQItem q="How do I add money to my wallet?" a="Go to the Wallet tab and tap Add Money. You can add via UPI, card, or net banking through Razorpay." />
          <FAQItem q="Is my wallet balance secure?" a="Yes. MLock Wallet operates under RBI PPI guidelines with a maximum balance of ₹2,000." />
          <FAQItem q="What if the locker does not open?" a="Tap the Customer Support button to connect with our AI assistant or contact our support team immediately." />
        </Section>

        <Section title="Follow Us">
          <div style={{ display: 'flex', gap: 10, padding: 16 }}>
            <a href="https://instagram.com/mlock.in" target="_blank" rel="noopener noreferrer" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '14px 8px', borderRadius: 12, background: '#f8fafc', textDecoration: 'none' }}>
              <FaInstagram size={20} color="#e1306c" />
              <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>Instagram</span>
            </a>
            <a href="https://twitter.com/mlock_in" target="_blank" rel="noopener noreferrer" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '14px 8px', borderRadius: 12, background: '#f8fafc', textDecoration: 'none' }}>
              <FaTwitter size={20} color="#1da1f2" />
              <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>Twitter</span>
            </a>
            <a href="https://linkedin.com/company/mlock" target="_blank" rel="noopener noreferrer" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '14px 8px', borderRadius: 12, background: '#f8fafc', textDecoration: 'none' }}>
              <FaLinkedin size={20} color="#0077b5" />
              <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>LinkedIn</span>
            </a>
          </div>
        </Section>

        <Section title="Account">
          <MenuRow icon={LogOut} iconBg="#fef2f2" iconColor="#dc2626" label="Log Out" danger onClick={handleLogout} />
        </Section>
      </div>

      <EditProfileModal
        open={editOpen}
        currentName={profile?.fullName ?? null}
        currentEmail={profile?.email ?? null}
        token={token!}
        onClose={() => setEditOpen(false)}
      />
    </div>
  );
}
