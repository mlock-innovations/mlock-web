'use client';

import { Languages } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '@/lib/i18n';
import { LANGUAGE_NAMES, otherLanguage } from '@/lib/i18n/language-preference';

const ACTIVE = '#22c55e';
const IDLE = '#94a3b8';

interface LanguageRowProps {
  /** The language showing now. */
  readonly language: AppLanguage;
  /** Applies a language. The row waits for it to finish, and copes if it fails. */
  readonly onChange: (language: AppLanguage) => Promise<void> | void;
}

/** Profile's Language setting: English on the left of a switch, Hindi on the right, like the phone app. */
export function LanguageRow({ language, onChange }: LanguageRowProps) {
  const { t } = useTranslation();
  const [switching, setSwitching] = useState(false);
  const isHindi = language === 'hi';
  const label = t('profile.menu.language');

  const toggle = async (): Promise<void> => {
    if (switching) return;
    setSwitching(true);
    try {
      await onChange(otherLanguage(language));
    } catch {
      // The language stays as it was; nothing else to do.
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderBottom: '1px solid #f8fafc' }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Languages size={17} color="#16a34a" aria-hidden="true" />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 14, fontWeight: 600, color: '#0f172a' }}>{label}</p>
        <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{LANGUAGE_NAMES[language]}</p>
      </div>
      {switching ? (
        <span role="status" aria-label={t('common.loading')} className="inline-block size-[18px] animate-spin rounded-full border-2 border-slate-200 border-t-green-500" />
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: isHindi ? IDLE : ACTIVE }}>EN</span>
          <button
            type="button"
            role="switch"
            aria-checked={isHindi}
            aria-label={label}
            onClick={() => void toggle()}
            style={{ width: 36, height: 20, borderRadius: 10, border: 'none', padding: 2, cursor: 'pointer', background: isHindi ? ACTIVE : '#e2e8f0', display: 'flex', alignItems: 'center' }}
          >
            <span style={{ width: 16, height: 16, borderRadius: 8, background: '#ffffff', transform: isHindi ? 'translateX(16px)' : 'translateX(0)', transition: 'transform 120ms' }} />
          </button>
          <span style={{ fontSize: 12, fontWeight: 700, color: isHindi ? ACTIVE : IDLE }}>हि</span>
        </div>
      )}
    </div>
  );
}
