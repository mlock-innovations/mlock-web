'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Map, Receipt, Wallet, Bookmark, User, ChevronLeft, ChevronRight } from 'lucide-react';

const TABS = [
  { href: '/dashboard', label: 'Home', icon: Map },
  { href: '/bookings', label: 'Bookings', icon: Receipt },
  { href: '/wallet', label: 'Wallet', icon: Wallet },
  { href: '/saved', label: 'Saved', icon: Bookmark },
  { href: '/profile', label: 'Profile', icon: User },
];

interface Props {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function AppShellNav({ collapsed, onToggleCollapse }: Props) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex items-stretch bg-white pb-[env(safe-area-inset-bottom)]"
        style={{ borderTop: '1px solid #f1f5f9', boxShadow: '0 -4px 20px rgba(0,0,0,0.06)', borderRadius: '20px 20px 0 0' }}
      >
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link key={href} href={href} className="flex-1 flex flex-col items-center justify-center gap-1" style={{ padding: '10px 4px 8px' }}>
              <div
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: 44, height: 26, borderRadius: 13,
                  background: active ? '#f0fdf4' : 'transparent',
                  transition: 'background 0.15s ease',
                }}
              >
                <Icon size={20} strokeWidth={2.2} color={active ? '#16a34a' : '#94a3b8'} />
              </div>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: active ? '#16a34a' : '#94a3b8' }}>{label}</span>
            </Link>
          );
        })}
      </nav>

      <nav
        className="hidden md:flex md:flex-col sticky top-0 h-screen overflow-y-auto bg-white border-r border-[#e2e8f0]"
        style={{ paddingTop: 24, paddingBottom: 24, paddingLeft: collapsed ? 12 : 16, paddingRight: collapsed ? 12 : 16 }}
      >
        <Link
          href="/dashboard"
          style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', marginBottom: 32, justifyContent: collapsed ? 'center' : 'flex-start', paddingLeft: collapsed ? 0 : 8 }}
        >
          <div style={{ width: 32, height: 32, borderRadius: 8, background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>M</span>
          </div>
          {!collapsed && <span style={{ fontWeight: 700, fontSize: 18, color: '#0f172a' }}>MLock</span>}
        </Link>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
          {TABS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                title={collapsed ? label : undefined}
                style={{ display: 'block', borderLeft: `3px solid ${active ? '#16a34a' : 'transparent'}`, textDecoration: 'none' }}
              >
                <div
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: collapsed ? '10px 0 10px 9px' : '10px 12px 10px 9px',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    borderRadius: '0 10px 10px 0',
                    fontSize: 14, fontWeight: 600,
                    background: active ? '#f0fdf4' : 'transparent',
                    color: active ? '#16a34a' : '#64748b',
                    transition: 'background 0.12s ease',
                  }}
                  onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = '#f8fafc'; }}
                  onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent'; }}
                >
                  <Icon size={20} strokeWidth={2} color={active ? '#16a34a' : '#64748b'} style={{ flexShrink: 0 }} />
                  {!collapsed && label}
                </div>
              </Link>
            );
          })}
        </div>

        <button
          onClick={onToggleCollapse}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: '10px 9px',
            borderRadius: 10, border: 'none', background: 'transparent', cursor: 'pointer',
            fontSize: 13, fontWeight: 600, color: '#94a3b8', marginTop: 8,
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          {!collapsed && 'Collapse'}
        </button>
      </nav>
    </>
  );
}
