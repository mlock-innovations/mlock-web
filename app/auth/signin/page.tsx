'use client';

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { CodeStep } from '@/components/auth/CodeStep';
import { PhoneStep } from '@/components/auth/PhoneStep';
import { useAuthController, useAuthState } from '@/lib/auth/auth-context';
import { RECAPTCHA_CONTAINER_ID } from '@/lib/auth/recaptcha-container';
import { SESSION_ENDED_MESSAGE } from '@/lib/auth/sign-in-problems';
import { useSignIn } from '@/lib/auth/use-sign-in';
import { useCountdown } from '@/lib/use-countdown';

/** How long the person waits before another code can be requested. Same as the mobile app. */
const RESEND_WAIT_SECONDS = 30;

export default function SignInPage() {
  const router = useRouter();
  const controller = useAuthController();
  const auth = useAuthState();
  const { state, flow } = useSignIn();
  const { secondsLeft, start } = useCountdown();

  // Anyone who is signed in, whether already or just now, has no business on this page.
  useEffect(() => {
    if (auth.status === 'signedIn') router.replace('/dashboard');
  }, [auth.status, router]);

  // Every time the code step appears, the person waits before asking for another code.
  useEffect(() => {
    if (state.step === 'otp') start(RESEND_WAIT_SECONDS);
  }, [state.step, start]);

  async function handleResend() {
    await flow.resendCode();
    if (flow.getState().problem === null) start(RESEND_WAIT_SECONDS);
  }

  // A problem from the flow wins. Otherwise, if the session ended behind the person's back, say so.
  const message = state.problem?.message ?? (auth.notice === 'session-ended' ? SESSION_ENDED_MESSAGE : null);

  // Still reading the stored session, or signed in and on the way to the dashboard.
  if (auth.status !== 'signedOut') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--gray-light)' }}>
        <Loader2 size={24} color="#94a3b8" className="animate-spin" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--gray-light)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      {/* Logo */}
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '7px', textDecoration: 'none', marginBottom: '32px' }}>
        <div style={{ width: '28px', height: '28px', background: 'var(--blue)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ color: '#fff', fontWeight: 700, fontSize: '13px' }}>M</span>
        </div>
        <span style={{ fontWeight: 600, fontSize: '17px', color: 'var(--black)' }}>MLock</span>
      </Link>

      {/* Card */}
      <div style={{ background: '#fff', borderRadius: '20px', padding: '40px', width: '100%', maxWidth: '400px', border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
        {state.step === 'phone' ? (
          <PhoneStep
            phone={state.phone}
            busy={state.busy}
            message={message}
            onPhoneChange={(raw) => {
              controller.dismissNotice();
              flow.setPhone(raw);
            }}
            onSubmit={() => {
              void flow.sendCode();
            }}
          />
        ) : (
          <CodeStep
            phone={state.phone}
            code={state.code}
            busy={state.busy}
            message={message}
            resendSecondsLeft={secondsLeft}
            onCodeChange={flow.setCode}
            onVerify={() => {
              void flow.verify();
            }}
            onResend={() => {
              void handleResend();
            }}
            onBack={flow.goBack}
          />
        )}

        {/* The invisible reCAPTCHA attaches here. It must exist on both steps, because a code can be resent. */}
        <div id={RECAPTCHA_CONTAINER_ID} />

        <p style={{ fontSize: '12px', color: 'var(--gray)', textAlign: 'center', marginTop: '24px', lineHeight: 1.6 }}>
          By signing in you agree to our{' '}
          <Link href="/terms" style={{ color: 'var(--blue)', textDecoration: 'none' }}>Terms</Link>
          {' '}and{' '}
          <Link href="/privacy" style={{ color: 'var(--blue)', textDecoration: 'none' }}>Privacy Policy</Link>
        </p>
      </div>
    </div>
  );
}
