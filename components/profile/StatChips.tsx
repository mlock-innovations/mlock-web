'use client';

import { Loader2, Receipt, Wallet } from 'lucide-react';
import type { ElementType } from 'react';
import { useTranslation } from 'react-i18next';
import type { StatValue } from '@/lib/profile/stat-value';

interface ChipProps {
  readonly icon: ElementType;
  readonly iconBg: string;
  readonly iconColor: string;
  readonly label: string;
  readonly value: StatValue;
}

function Chip({ icon: Icon, iconBg, iconColor, label, value }: ChipProps) {
  const { t } = useTranslation();
  return (
    <div style={{ flex: 1, background: '#fff', borderRadius: 14, padding: 12, display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
      <div style={{ width: 30, height: 30, borderRadius: 8, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={15} color={iconColor} />
      </div>
      <div>
        <p style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>{label}</p>
        {value.kind === 'loading' ? (
          <span role="status" aria-label={t('common.loading')} style={{ display: 'inline-flex' }}>
            <Loader2 size={14} color="#0f172a" className="animate-spin" />
          </span>
        ) : (
          <p style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{value.kind === 'failed' ? '—' : value.text}</p>
        )}
      </div>
    </div>
  );
}

/** The two small tiles under the name card: wallet balance and number of bookings, like the phone. */
export function StatChips({ wallet, bookings }: { readonly wallet: StatValue; readonly bookings: StatValue }) {
  const { t } = useTranslation();
  return (
    <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
      <Chip icon={Wallet} iconBg="#f0fdf4" iconColor="#16a34a" label={t('profile.wallet')} value={wallet} />
      <Chip icon={Receipt} iconBg="#eff6ff" iconColor="#2563eb" label={t('profile.bookings')} value={bookings} />
    </div>
  );
}
