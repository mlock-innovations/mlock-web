'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { AppDialogProvider } from '@/components/dialogs/AppDialog';
import { createBrowserAuthController } from '@/lib/auth/browser-auth-controller';
import { signOutOfFirebase } from '@/lib/auth/firebase-sign-out';
import '@/lib/i18n';
import { useRestoreSavedLanguage } from '@/lib/i18n/use-language';

export function Providers({ children }: { children: React.ReactNode }) {
  // Applies the language this device saved last time, for every page.
  useRestoreSavedLanguage();

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: 1,
          },
        },
      })
  );

  // Created once per page load. Creating it has no side effects: nothing is read or listened to until the
  // provider mounts. When a session ends for any reason, cached data is dropped so the next person to
  // sign in on this browser can never see the previous person's bookings or wallet.
  const [authController] = useState(() =>
    createBrowserAuthController({
      firebaseSignOut: signOutOfFirebase,
      onSessionEnded: () => {
        queryClient.clear();
      },
    }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider controller={authController}>
        <AppDialogProvider>{children}</AppDialogProvider>
      </AuthProvider>
      {process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
