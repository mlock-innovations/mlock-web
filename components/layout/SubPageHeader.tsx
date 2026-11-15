'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IoArrowBack } from 'react-icons/io5';
import { PageHeader } from './PageHeader';

interface SubPageHeaderProps {
  title: string;
  /** What the back button does. Each page decides (go back in history, or to a fixed page). */
  onBack: () => void;
  /** Shown at the right end of the bar. */
  action?: ReactNode;
  maxWidth?: number | undefined;
}

/** The title bar of a page you open from another page: the same bar as every page, with a back button in front of the title. */
export function SubPageHeader({ title, onBack, action, maxWidth }: SubPageHeaderProps) {
  const { t } = useTranslation();
  return (
    <PageHeader
      title={title}
      action={action}
      maxWidth={maxWidth}
      leading={
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.back')}
          style={{
            width: 36,
            height: 36,
            flexShrink: 0,
            borderRadius: 10,
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <IoArrowBack size={20} color="#0f172a" aria-hidden="true" />
        </button>
      }
    />
  );
}
