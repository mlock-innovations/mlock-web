'use client';

import { useState, useEffect } from 'react';
import { AppShellNav } from './AppShellNav';
import { TopBar } from './TopBar';

const EXPANDED_WIDTH = 240;
const COLLAPSED_WIDTH = 76;
const STORAGE_KEY = 'mlock_sidebar_collapsed';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === 'true') setCollapsed(true);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  };

  const sidebarWidth = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;

  return (
    <div
      style={{ height: '100dvh', background: '#f8fafc', gridTemplateColumns: `${sidebarWidth}px 1fr`, overflow: 'hidden' }}
      className="md:grid"
    >
      <AppShellNav collapsed={collapsed} onToggleCollapse={toggleCollapsed} />
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        <TopBar />
        <main
          className="pb-20 md:pb-0"
          style={{ flex: 1, overflowY: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column' }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
