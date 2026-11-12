'use client';

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { CodeStep } from '@/components/auth/CodeStep';
import { PhoneStep } from '@/components/auth/PhoneStep';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { useAuthState } from '@/lib/auth/auth-context';
import { RECAPTCHA_CONTAINER_ID } from '@/lib/auth/recaptcha-container';
import { useSignIn } from '@/lib/auth/use-sign-in';
import { useSignOut } from '@/lib/auth/use-sign-out';
import { useCountdown } from '@/lib/use-countdown';

/** How long the person waits before another code can be requested. Same as the sign-in page. */
const RESEND_WAIT_SECONDS = 30;
const CONFIRM_WORD = 'DELETE';
const FALLBACK_ERROR = 'We could not delete your account. Check your connection and try again.';

const DELETED_ITEMS = [
  'Your name, phone number, email address and profile photo',
  'Your saved stations and your notifications',
  'Your storage PIN and your sign-in to MLock',
];

const KEPT_ITEMS = [
  'Booking, payment and wallet records, without your name or phone number. We keep these for accounting and refunds.',
  'Support tickets you raised stay on record, but what you wrote in them is removed.',
];

const BLOCKERS = [
  'A booking that is in progress',
  'A charge you have not paid yet',
  'Money left in your MLock wallet. Contact MLock support to withdraw it first.',
];

function Shell({ children }: { children: ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--gray-light)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 16px' }}>
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '7px', textDecoration: 'none', marginBottom: '28px' }}>
        <div style={{ width: '28px', height: '28px', background: 'var(--blue)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ color: '#fff', fontWeight: 700, fontSize: '13px' }}>M</span>
        </div>
        <span style={{ fontWeight: 600, fontSize: '17px', color: 'var(--black)' }}>MLock</span>
      </Link>
      <div style={{ background: '#fff', borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '480px', border: '1px solid rgba(0,0,0,0.08)' }}>
        {children}
      </div>
    </div>
  );
}

function ItemList({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <section style={{ marginTop: '20px' }}>
      <h2 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--black)', margin: '0 0 8px' }}>{title}</h2>
      <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '14px', lineHeight: 1.6, color: 'var(--gray)' }}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function Explanation() {
  return (
    <>
      <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--black)', margin: 0 }}>Delete your MLock account</h1>
      <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'var(--gray)', margin: '12px 0 0' }}>
        Deleting your account is permanent. It cannot be undone, and you will not be able to sign in with this phone number to see your old data.
      </p>
      <ItemList title="What we delete" items={DELETED_ITEMS} />
      <ItemList title="What we keep" items={KEPT_ITEMS} />
      <ItemList title="You cannot delete your account while you have" items={BLOCKERS} />
    </>
  );
}

export default function DeleteAccountPage() {
  const auth = useAuthState();
  const { state, flow } = useSignIn();
  const { secondsLeft, start } = useCountdown();
  const signOut = useSignOut();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Every time the code step appears, the person waits before asking for another code.
  useEffect(() => {
    if (state.step === 'otp') start(RESEND_WAIT_SECONDS);
  }, [state.step, start]);

  async function handleResend() {
    await flow.resendCode();
    if (flow.getState().problem === null) start(RESEND_WAIT_SECONDS);
  }

  async function handleDelete() {
    const token = auth.token;
    if (token === null || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.delete('/api/v1/users/me', token);
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : FALLBACK_ERROR);
      setBusy(false);
      return;
    }
    setDone(true);
    setBusy(false);
    // The account is already gone on the server. This clears the browser's copy of the session.
    signOut().catch(() => undefined);
  }

  if (done) {
    return (
      <Shell>
        <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--black)', margin: 0 }}>Your account has been deleted</h1>
        <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'var(--gray)', margin: '12px 0 20px' }}>
          Your personal details have been removed and you have been signed out.
        </p>
        <Link href="/" style={{ color: 'var(--blue)', fontSize: '14px', textDecoration: 'none' }}>Back to MLock</Link>
      </Shell>
    );
  }

  // Still reading the stored session.
  if (auth.status !== 'signedOut' && auth.status !== 'signedIn') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--gray-light)' }}>
        <Loader2 size={24} color="#94a3b8" className="animate-spin" />
      </div>
    );
  }

  if (auth.status === 'signedIn') {
    return (
      <Shell>
        <Explanation />
        <section style={{ marginTop: '28px' }}>
          <label htmlFor="delete-confirm" style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: 'var(--black)', marginBottom: '8px' }}>
            Type DELETE to confirm
          </label>
          <input
            id="delete-confirm"
            value={typed}
            autoComplete="off"
            onChange={(event) => setTyped(event.target.value)}
            style={{ width: '100%', padding: '10px 12px', fontSize: '15px', border: '1px solid rgba(0,0,0,0.2)', borderRadius: '10px', boxSizing: 'border-box' }}
          />
          {error !== null && (
            <p role="alert" style={{ fontSize: '13px', lineHeight: 1.5, color: '#dc2626', margin: '10px 0 0' }}>{error}</p>
          )}
          <button
            type="button"
            disabled={typed !== CONFIRM_WORD || busy}
            onClick={() => {
              void handleDelete();
            }}
            style={{
              marginTop: '16px',
              width: '100%',
              padding: '12px',
              fontSize: '15px',
              fontWeight: 600,
              color: '#fff',
              background: '#dc2626',
              border: 'none',
              borderRadius: '10px',
              opacity: typed !== CONFIRM_WORD || busy ? 0.5 : 1,
              cursor: typed !== CONFIRM_WORD || busy ? 'not-allowed' : 'pointer',
            }}
          >
            {busy ? 'Deleting\u2026' : 'Delete my account'}
          </button>
        </section>
      </Shell>
    );
  }

  const message = state.problem?.message ?? null;
  return (
    <Shell>
      <Explanation />
      <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'var(--gray)', margin: '24px 0 16px' }}>
        To make sure only you can delete your account, sign in with your phone number first.
      </p>
      {state.step === 'phone' ? (
        <PhoneStep
          phone={state.phone}
          busy={state.busy}
          message={message}
          onPhoneChange={flow.setPhone}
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
    </Shell>
  );
}
