'use client';

import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';

// useAuth() already redirects to /auth/signin internally when there's no token
// (see lib/useAuth.ts). This component's only job is to hold off rendering the
// real page content until that check has actually completed — otherwise a
// logged-out user would see a flash of the real dashboard/wallet/etc before
// the redirect kicks in.
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { token, ready } = useAuth();

  if (!ready || !token) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <Loader2 size={24} color="#94a3b8" className="animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
