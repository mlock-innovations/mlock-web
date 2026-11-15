'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuthState } from './auth/auth-context';

/**
 * What the signed-in pages use. `ready` is true only when there is a session, so pages can hold back
 * until it is. When nobody is signed in, whether from the start or because the session ended while the
 * page was open, the person is sent to the sign-in page.
 */
export function useAuth() {
  const router = useRouter();
  const { status, token, userId } = useAuthState();

  useEffect(() => {
    if (status === 'signedOut') {
      router.replace('/auth/signin');
    }
  }, [status, router]);

  return { token, userId, ready: status === 'signedIn' };
}
