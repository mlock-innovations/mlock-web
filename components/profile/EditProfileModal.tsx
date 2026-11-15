'use client';

import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AvatarIcon } from '@/components/profile/AvatarIcon';
import { useAppDialog } from '@/components/dialogs/AppDialog';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { AVATAR_PRESETS } from '@/lib/avatar/presets';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ProfileUpdates {
  fullName?: string;
  email?: string;
}

export interface EditProfileModalProps {
  readonly open: boolean;
  readonly currentName: string | null;
  readonly currentEmail: string | null;
  readonly token: string;
  /** Which avatar is chosen right now (0 to 9). */
  readonly avatarIndex: number;
  /** Called the moment an avatar is tapped. The avatar is saved on this device only. */
  readonly onAvatarChange: (index: number) => void;
  readonly onClose: () => void;
}

const LABEL_STYLE: CSSProperties = { fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 6, display: 'block' };
const INPUT_STYLE: CSSProperties = { width: '100%', padding: '12px 14px', borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 14, marginBottom: 16, outline: 'none', boxSizing: 'border-box' };

/**
 * The Edit Profile window. While closed it renders nothing, so the form below is created fresh every
 * time it opens: it takes its starting name and email at that moment and never changes them, even if
 * the profile refreshes in the background while someone is typing.
 */
export function EditProfileModal(props: EditProfileModalProps) {
  if (props.open === false) return null;
  return <EditProfileForm {...props} />;
}

function EditProfileForm({ currentName, currentEmail, token, avatarIndex, onAvatarChange, onClose }: EditProfileModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const dialog = useAppDialog();
  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const [initial] = useState(() => ({ name: currentName ?? '', email: currentEmail ?? '' }));
  const [name, setName] = useState(initial.name);
  const [email, setEmail] = useState(initial.email);
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (updates: ProfileUpdates) => api.patch('/api/v1/users/me', updates, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      dialog.show({
        title: t('profile.editProfile.updateSuccess'),
        message: t('profile.editProfile.updateSuccessMsg'),
      });
      onClose();
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : t('profile.editProfile.updateFailedMsg'));
    },
  });

  const handleSave = () => {
    setError('');
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedEmail.length > 0 && EMAIL_PATTERN.test(trimmedEmail) === false) {
      setError(t('profile.editProfile.invalidEmailMsg'));
      return;
    }
    const updates: ProfileUpdates = {};
    if (trimmedName.length > 0 && (trimmedName === initial.name) === false) updates.fullName = trimmedName;
    if (trimmedEmail.length > 0 && (trimmedEmail === initial.email) === false) updates.email = trimmedEmail;
    if (Object.keys(updates).length === 0) {
      onClose();
      return;
    }
    mutation.mutate(updates);
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20 }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ background: '#fff', borderRadius: 20, padding: 24, width: '100%', maxWidth: 400, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 id={titleId} style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>{t('profile.editProfile.title')}</h2>
          <button
            type="button"
            data-testid="modal-close"
            onClick={onClose}
            aria-label={t('common.cancel')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        <p style={LABEL_STYLE}>{t('profile.editProfile.chooseAvatar')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 20 }}>
          {AVATAR_PRESETS.map((preset, index) => {
            const selected = index === avatarIndex;
            return (
              <button
                key={preset.key}
                type="button"
                data-testid={'avatar-option-' + index}
                aria-pressed={selected}
                aria-label={t('profile.editProfile.chooseAvatar') + ' ' + (index + 1)}
                onClick={() => onAvatarChange(index)}
                style={{ position: 'relative', aspectRatio: '1 / 1', borderRadius: 14, border: '2px solid ' + (selected ? '#22c55e' : '#f1f5f9'), background: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <AvatarIcon preset={preset} size={36} iconSize={20} />
                {selected && (
                  <span
                    aria-hidden="true"
                    style={{ position: 'absolute', top: -4, right: -4, width: 16, height: 16, borderRadius: 8, background: '#22c55e', border: '1.5px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Check size={10} color="#fff" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <label htmlFor={nameId} style={LABEL_STYLE}>{t('profile.editProfile.fullName')}</label>
        <input
          id={nameId}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('profile.editProfile.fullNamePlaceholder')}
          style={INPUT_STYLE}
        />

        <label htmlFor={emailId} style={LABEL_STYLE}>{t('profile.editProfile.email')}</label>
        <input
          id={emailId}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('profile.editProfile.emailPlaceholder')}
          type="email"
          style={INPUT_STYLE}
        />

        {error && (
          <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, marginBottom: 16 }}>
            <AlertCircle size={14} color="#dc2626" />
            <span style={{ fontSize: 13, color: '#dc2626' }}>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={mutation.isPending}
          style={{ width: '100%', padding: 14, background: mutation.isPending ? '#94a3b8' : '#0f172a', color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: mutation.isPending ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {mutation.isPending ? t('profile.editProfile.saving') : t('profile.editProfile.saveChanges')}
        </button>
      </div>
    </div>
  );
}
