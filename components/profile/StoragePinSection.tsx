'use client';

import { Key } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MenuRow } from '@/components/profile/MenuRow';
import { Section } from '@/components/profile/Section';
import type { PinStatus } from '@/lib/money-flow/phone-storage/pin-status';
import { pinMode, pinRowSubtitle } from '@/lib/pin/pin-rules';
import type { PinRowSubtitle } from '@/lib/pin/pin-rules';

const SUBTITLE_KEYS: Record<PinRowSubtitle, string> = {
  temporary: 'pin.rowSubTemporary',
  set: 'pin.rowSubSet',
  notSet: 'pin.rowSubNotSet',
};

/**
 * Profile's "Security" section with the one row for the storage PIN. While the PIN status is not known yet
 * (null) nothing is shown, so the row never claims "Not set yet" for a PIN the person already has.
 */
export function StoragePinSection({ status }: { readonly status: PinStatus | null }) {
  const { t } = useTranslation();
  if (status === null) return null;
  const mode = pinMode(status);
  return (
    <Section title={t('pin.securityTitle')}>
      <MenuRow
        icon={Key}
        iconBg="#fffbeb"
        iconColor="#b45309"
        label={t(mode === 'change' ? 'pin.rowChange' : 'pin.rowSet')}
        subtitle={t(SUBTITLE_KEYS[pinRowSubtitle(status)])}
        href={`/profile/pin?mode=${mode}`}
        hideBorder
      />
    </Section>
  );
}
