'use client';

import { formatPaise } from '@/lib/money-flow/format-paise';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Wallet, Receipt,
  LogOut, Loader2, AlertCircle, Lock, Bookmark,
} from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';
import { useSignOut } from '@/lib/auth/use-sign-out';
import { useAppDialog } from '@/components/dialogs/AppDialog';
import { useTranslation } from 'react-i18next';
import { EmailReminderCard } from '@/components/verify-email-screen/EmailReminderCard';
import { PinReminderCard } from '@/components/profile/PinReminderCard';
import { StoragePinSection } from '@/components/profile/StoragePinSection';
import { usePinStatus } from '@/lib/money-flow/phone-storage/use-pin-status';
import { pinReminderMode } from '@/lib/pin/pin-rules';
import { settledData } from '@/lib/settled-data';
import { LanguageSetting } from '@/components/profile/LanguageSetting';
import { PageHeader } from '@/components/layout/PageHeader';
import { IdentityCard } from '@/components/profile/IdentityCard';
import { EditProfileModal } from '@/components/profile/EditProfileModal';
import { useAvatar } from '@/lib/avatar/use-avatar';
import { MenuRow } from '@/components/profile/MenuRow';
import { ProfileContentSections } from '@/components/profile/ProfileContentSections';
import { Section } from '@/components/profile/Section';
import { StatChips } from '@/components/profile/StatChips';
import { fetchBookingCount } from '@/lib/bookings/booking-count';
import { chipValue } from '@/lib/profile/stat-value';
import { requireToken } from '@/lib/require-token';
import { isEmailVerified, shouldShowEmailReminder } from '@/lib/email-verification/reminder';

interface UserProfile {
  userId: string;
  phoneNumber: string;
  fullName: string | null;
  email: string | null;
  emailVerified?: boolean;
  profilePhotoUrl: string | null;
  isActive: boolean;
  preferredLanguage: string;
}
interface AuthMeResponse { data: { user: UserProfile } }
interface WalletBalanceResponse { data: { balance_paise: number; is_locked: boolean } }


export default function ProfilePage() {
  const signOut = useSignOut();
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

  const bookingCount = useQuery({
    queryKey: ['booking-count'],
    queryFn: () => fetchBookingCount(api, requireToken(token)),
    enabled: ready && token !== null,
    staleTime: 60 * 1000,
  });

  const avatar = useAvatar(profile?.userId);
  // Null until the answer is fresh and trusted, so a PIN the person already has is never called missing.
  const pinStatus = settledData(usePinStatus());
  const dialog = useAppDialog();
  const { t } = useTranslation();

  const handleLogout = () => {
    dialog.show({
      title: t('profile.logout.title'),
      message: t('profile.logout.message'),
      buttons: [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('profile.logout.confirm'), style: 'destructive', onPress: () => void signOut() },
      ],
    });
  };

  if (!ready || loadingProfile) {
    return (
      <div style={{ flex: '1 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={24} color="#94a3b8" className="animate-spin" />
      </div>
    );
  }

  const displayName = profile?.fullName ?? t('profile.defaultName');
  const phoneNumber = profile?.phoneNumber ?? '';
  const email = profile?.email ?? null;
  const isLocked = wallet?.is_locked ?? false;
  const pinReminder = pinReminderMode(pinStatus);

  return (
    <div style={{ flex: '1 0 auto' }}>
      <PageHeader title={t('profile.title')} />

      <div style={{ maxWidth: 640, margin: '0 auto', padding: '16px 20px' }}>
        {(profileError || walletError) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, marginBottom: 16 }}>
            <AlertCircle size={14} color="#dc2626" />
            <span style={{ fontSize: 13, color: '#dc2626' }}>{t('profile.loadError')}</span>
          </div>
        )}

        {isLocked && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 12, marginBottom: 16 }}>
            <Lock size={14} color="#c2410c" />
            <span style={{ fontSize: 13, color: '#c2410c' }}>{t('profile.walletLockedBanner')}</span>
          </div>
        )}

        <IdentityCard
          displayName={displayName}
          phoneNumber={phoneNumber}
          email={email}
          emailVerified={isEmailVerified(profile)}
          preset={avatar.preset}
          onEdit={() => setEditOpen(true)}
        />

        <StatChips
          wallet={chipValue({ isLoading: loadingWallet, isError: walletError !== null, data: wallet?.balance_paise }, formatPaise)}
          bookings={chipValue({ isLoading: bookingCount.isLoading, isError: bookingCount.isError, data: bookingCount.data }, (count) => String(count))}
        />

        {pinReminder !== null && (
          <div style={{ marginBottom: 12 }}>
            <PinReminderCard mode={pinReminder} />
          </div>
        )}

        {shouldShowEmailReminder(profile) && email && (
          <div style={{ marginBottom: 12 }}>
            <EmailReminderCard email={email} />
          </div>
        )}

        <Section title={t('profile.sections.updates')}>
          <MenuRow icon={Bookmark} iconBg="#f0fdf4" iconColor="#16a34a" label={t('profile.menu.savedStations')} subtitle={t('profile.menu.savedStationsSub')} href="/saved" />
        </Section>

        <Section title={t('profile.sections.myOrders')}>
          <MenuRow icon={Receipt} iconBg="#f0fdf4" iconColor="#16a34a" label={t('profile.menu.bookingHistory')} subtitle={t('profile.menu.bookingHistorySub')} href="/bookings" />
          <MenuRow icon={Wallet} iconBg="#eff6ff" iconColor="#2563eb" label={t('profile.menu.walletTransactions')} subtitle={t('profile.menu.walletTransactionsSub')} href="/wallet" />
          <MenuRow icon={AlertCircle} iconBg="#fef2f2" iconColor="#dc2626" label={t('profile.menu.outstandingCharges')} subtitle={t('profile.menu.outstandingChargesSub')} href="/outstanding-charges" />
        </Section>

        <StoragePinSection status={pinStatus} />

        <Section title={t('profile.sections.preferences')}>
          <LanguageSetting />
        </Section>

        <ProfileContentSections />

        <Section title={t('profile.sections.account')}>
          <MenuRow icon={LogOut} iconBg="#fef2f2" iconColor="#dc2626" label={t('profile.menu.logOut')} danger onClick={handleLogout} />
        </Section>
      </div>

      {typeof token === 'string' && (
        <EditProfileModal
          open={editOpen}
          currentName={profile?.fullName ?? null}
          currentEmail={profile?.email ?? null}
          token={token}
          avatarIndex={avatar.index}
          onAvatarChange={avatar.choose}
          onClose={() => setEditOpen(false)}
        />
      )}
    </div>
  );
}
