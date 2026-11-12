'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api } from '@/lib/api';
import { fetchEmailProfile } from '@/lib/email-verification/api';
import type { EmailVerification } from '@/lib/email-verification/use-email-verification';
import { useEmailVerification } from '@/lib/email-verification/use-email-verification';
import { EMAIL_PROFILE_QUERY_KEY, PROFILE_QUERY_KEY } from '@/lib/email-verification/query-keys';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';

export type VerifyView = 'loading' | 'load-failed' | 'no-email' | 'intro' | 'code' | 'done';

/** Everything the Verify Email screen needs, so the screen itself only has to draw it. */
export interface VerifyEmailScreenModel {
  readonly view: VerifyView;
  /** The email being verified; null until loaded, or when the profile has none. */
  readonly email: string | null;
  readonly retry: () => void;
  readonly code: EmailVerification['code'];
  readonly problem: EmailVerification['problem'];
  readonly note: EmailVerification['note'];
  readonly secondsLeft: EmailVerification['secondsLeft'];
  readonly sending: EmailVerification['sending'];
  readonly verifying: EmailVerification['verifying'];
  readonly sendCode: EmailVerification['sendCode'];
  readonly changeCode: EmailVerification['changeCode'];
}

export function useVerifyEmailScreen(): VerifyEmailScreenModel {
  const { token, ready } = useAuth();
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: EMAIL_PROFILE_QUERY_KEY,
    queryFn: () => fetchEmailProfile(api, requireToken(token)),
    enabled: ready && token !== null,
  });

  // Refreshes the Profile page's user too, so its "Verify your email" reminder goes away by itself.
  const onVerified = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
  }, [queryClient]);
  // Nothing can be sent before the profile has loaded, which needs a token, so '' is never actually used.
  const flow = useEmailVerification({ api, token: token ?? '', onVerified });

  const data = profile.data;
  let view: VerifyView;
  if (flow.phase === 'done') view = 'done';
  else if (data === undefined) view = profile.isError ? 'load-failed' : 'loading';
  else if (data.verified) view = 'done';
  else if (data.email === null) view = 'no-email';
  else view = flow.phase;

  const retry = useCallback(() => {
    void profile.refetch();
  }, [profile]);

  return {
    view,
    email: data?.email ?? null,
    retry,
    code: flow.code,
    problem: flow.problem,
    note: flow.note,
    secondsLeft: flow.secondsLeft,
    sending: flow.sending,
    verifying: flow.verifying,
    sendCode: flow.sendCode,
    changeCode: flow.changeCode,
  };
}
