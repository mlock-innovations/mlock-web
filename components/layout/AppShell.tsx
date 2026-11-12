'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { shellChrome } from '@/lib/shell-visibility';
import { BottomTabBar } from './BottomTabBar';
import { PhoneActiveBanner } from './PhoneActiveBanner';
import { Sidebar } from './Sidebar';

const EXPANDED_WIDTH = 240;
const COLLAPSED_WIDTH = 76;
const STORAGE_KEY = 'mlock_sidebar_collapsed';

// The frame around every signed-in page. On a phone it is a full-height column like the mobile app: the
// page scrolls, and the running-booking banner and the tab bar stay at the bottom (hidden while booking).
// On a wide screen it is the side menu next to the page.
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { showTabBar, showBanner } = shellChrome(pathname);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === 'true') setCollapsed(true);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((previous) => {
      const next = !previous;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  };

  const sidebarWidth = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;

  return (
    <div
      className="flex h-dvh flex-col overflow-hidden bg-slate-50 md:grid"
      style={{ gridTemplateColumns: `${sidebarWidth}px 1fr` }}
    >
      <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapsed} />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:h-full">
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</main>
        {showBanner && <PhoneActiveBanner />}
        {showTabBar && <BottomTabBar />}
      </div>
    </div>
  );
}
