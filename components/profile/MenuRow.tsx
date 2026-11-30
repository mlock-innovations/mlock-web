'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties, ElementType } from 'react';

export interface MenuRowProps {
  readonly icon: ElementType;
  readonly iconBg: string;
  readonly iconColor: string;
  readonly label: string;
  readonly subtitle?: string;
  readonly danger?: boolean;
  /** A page of our own ("/wallet"), a phone or email link, or an outside web address. */
  readonly href?: string;
  readonly onClick?: () => void;
  /** Leaves out the thin line under the row; used for the last row of a section. */
  readonly hideBorder?: boolean;
}

function isOutsideWebAddress(href: string): boolean {
  return href.startsWith('https://') || href.startsWith('http://');
}

function opensDirectly(href: string): boolean {
  return href.startsWith('tel:') || href.startsWith('mailto:');
}

export function MenuRow({ icon: Icon, iconBg, iconColor, label, subtitle, danger, href, onClick, hideBorder }: MenuRowProps) {
  const interactive = href !== undefined || onClick !== undefined;

  const rowStyle: CSSProperties = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    padding: '14px 20px',
    background: 'none',
    border: 'none',
    borderBottom: hideBorder === true ? 'none' : '1px solid #f8fafc',
    textAlign: 'left',
    cursor: interactive ? 'pointer' : 'default',
  };

  const content = (
    <>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={17} color={iconColor} />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 14, fontWeight: 600, color: danger === true ? '#dc2626' : '#0f172a' }}>{label}</p>
        {subtitle !== undefined && subtitle !== '' && <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{subtitle}</p>}
      </div>
      {interactive && <ChevronRight size={15} color={danger === true ? '#fca5a5' : '#d1d5db'} />}
    </>
  );

  if (href !== undefined) {
    if (isOutsideWebAddress(href)) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" style={{ ...rowStyle, textDecoration: 'none' }}>
          {content}
        </a>
      );
    }
    if (opensDirectly(href)) {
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

  if (onClick !== undefined) {
    return (
      <button type="button" onClick={onClick} style={rowStyle}>
        {content}
      </button>
    );
  }

  return <div style={rowStyle}>{content}</div>;
}
