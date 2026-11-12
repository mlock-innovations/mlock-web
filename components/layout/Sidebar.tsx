'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IoChevronBack, IoChevronForward } from 'react-icons/io5';
import { useTranslation } from 'react-i18next';
import { isTabActive } from '@/lib/shell-visibility';
import { NAV_ITEMS } from './nav-config';
import { NavTabIcon } from './NavTabIcon';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

// The wide-screen side menu. It is the old desktop sidebar moved into its own file, now fed by the same
// list of tabs as the phone tab bar. Its look gets redesigned together with the wide layouts, page by page.
export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const { t } = useTranslation();
  const pathname = usePathname();

  return (
    <nav
      className="sticky top-0 hidden h-screen overflow-y-auto border-r border-[#e2e8f0] bg-white md:flex md:flex-col"
      style={{ paddingTop: 24, paddingBottom: 24, paddingLeft: collapsed ? 12 : 16, paddingRight: collapsed ? 12 : 16 }}
    >
      <Link
        href="/dashboard"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          textDecoration: 'none',
          marginBottom: 32,
          justifyContent: collapsed ? 'center' : 'flex-start',
          paddingLeft: collapsed ? 0 : 8,
        }}
      >
        <div style={{ width: 32, height: 32, borderRadius: 8, background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>M</span>
        </div>
        {!collapsed && <span style={{ fontWeight: 700, fontSize: 18, color: '#0f172a' }}>MLock</span>}
      </Link>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
        {NAV_ITEMS.map((item) => {
          const active = isTabActive(pathname, item.activePrefixes);
          const label = t(`tabs.${item.labelKey}`);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? label : undefined}
              aria-current={active ? 'page' : undefined}
              style={{ display: 'block', borderLeft: `3px solid ${active ? '#16a34a' : 'transparent'}`, textDecoration: 'none' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: collapsed ? '10px 0 10px 9px' : '10px 12px 10px 9px',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  borderRadius: '0 10px 10px 0',
                  fontSize: 14,
                  fontWeight: 600,
                  background: active ? '#f0fdf4' : 'transparent',
                  color: active ? '#16a34a' : '#64748b',
                }}
                onMouseEnter={(event) => {
                  if (!active) event.currentTarget.style.background = '#f8fafc';
                }}
                onMouseLeave={(event) => {
                  if (!active) event.currentTarget.style.background = 'transparent';
                }}
              >
                <NavTabIcon item={item} active={active} size={22} className="shrink-0" />
                {!collapsed && label}
              </div>
            </Link>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onToggleCollapse}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          justifyContent: collapsed ? 'center' : 'flex-start',
          padding: '10px 9px',
          borderRadius: 10,
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 600,
          color: '#94a3b8',
          marginTop: 8,
        }}
      >
        {collapsed ? <IoChevronForward size={18} aria-hidden="true" /> : <IoChevronBack size={18} aria-hidden="true" />}
        {!collapsed && 'Collapse'}
      </button>
    </nav>
  );
}
