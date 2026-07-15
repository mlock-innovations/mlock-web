'use client';

import Link from 'next/link';
import { User } from 'lucide-react';

// Mobile-only. On desktop the sidebar already shows the MLock logo and has a
// Profile nav item — a second top bar there would just duplicate both. On
// mobile the sidebar is replaced entirely by an icon-only bottom tab bar with
// no branding at all, so this is the only place either shows up there.
export function TopBar() {
  return (
    <header
      className="md:hidden"
      style={{
        position: 'sticky', top: 0, zIndex: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: 56, padding: '0 20px', flexShrink: 0,
        background: '#fff', borderBottom: '1px solid #e2e8f0',
      }}
    >
      <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
        <div style={{ width: 28, height: 28, borderRadius: 7, background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>M</span>
        </div>
        <span style={{ fontWeight: 700, fontSize: 16, color: '#0f172a' }}>MLock</span>
      </Link>
      <Link
        href="/profile"
        style={{ width: 32, height: 32, borderRadius: 16, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
      >
        <User size={16} color="#64748b" />
      </Link>
    </header>
  );
}
