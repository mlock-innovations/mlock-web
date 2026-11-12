'use client';

import { Pencil } from 'lucide-react';
import { IoCheckmarkCircle } from 'react-icons/io5';
import { useTranslation } from 'react-i18next';
import { AvatarIcon } from '@/components/profile/AvatarIcon';
import type { AvatarPreset } from '@/lib/avatar/presets';

interface IdentityCardProps {
  readonly displayName: string;
  readonly phoneNumber: string;
  /** The saved email, or null (an empty text counts as none). */
  readonly email: string | null;
  readonly emailVerified: boolean;
  readonly preset: AvatarPreset;
  /** Called when the person taps Edit, the pencil on the avatar, or "+ Add email". */
  readonly onEdit: () => void;
}

/** The card at the top of Profile: avatar, name, phone, email, and the Edit button. */
export function IdentityCard({ displayName, phoneNumber, email, emailVerified, preset, onEdit }: IdentityCardProps) {
  const { t } = useTranslation();
  const hasEmail = typeof email === 'string' && email.length > 0;

  return (
    <div style={{ background: '#fff', borderRadius: 16, padding: 20, display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <AvatarIcon preset={preset} size={60} iconSize={26} />
        <button
          type="button"
          data-testid="avatar-edit-badge"
          aria-label={t('profile.editProfile.title')}
          onClick={onEdit}
          style={{ position: 'absolute', bottom: 0, right: 0, width: 18, height: 18, borderRadius: 9, background: '#22c55e', border: '1.5px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, cursor: 'pointer' }}
        >
          <Pencil size={10} color="#fff" aria-hidden="true" />
        </button>
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 17, fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{displayName}</p>
        <p style={{ fontSize: 12.5, fontWeight: 500, color: '#64748b' }}>{phoneNumber}</p>
        {hasEmail ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <p style={{ fontSize: 12, color: '#94a3b8', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</p>
            {emailVerified && (
              <IoCheckmarkCircle data-testid="verified-tick" size={14} color="#16a34a" role="img" aria-label={t('verifyEmail.titleDone')} />
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onEdit}
            style={{ background: 'none', border: 'none', padding: 0, marginTop: 4, fontSize: 12, fontWeight: 700, color: '#22c55e', cursor: 'pointer' }}
          >
            {t('profile.addEmail')}
          </button>
        )}
      </div>

      <button
        type="button"
        data-testid="edit-button"
        onClick={onEdit}
        style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 20, padding: '7px 16px', fontSize: 12.5, fontWeight: 600, color: '#0f172a', cursor: 'pointer', flexShrink: 0 }}
      >
        {t('profile.edit')}
      </button>
    </div>
  );
}
