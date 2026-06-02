'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export function useAuth() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem('mlock_token');
    const uid = localStorage.getItem('mlock_uid');
    if (!t) {
      router.replace('/auth/signin');
      return;
    }
    setToken(t);
    setUserId(uid);
    setReady(true);
  }, [router]);

  return { token, userId, ready };
}
