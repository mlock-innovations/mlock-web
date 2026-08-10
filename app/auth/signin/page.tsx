'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { auth } from '@/lib/firebase';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
} from 'firebase/auth';

declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier;
  }
}

export default function SignInPage() {
  const router = useRouter();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);

  // If a session token already exists, this person is already logged in —
  // skip the sign-in form entirely and go straight to the dashboard.
  useEffect(() => {
    const existingToken = localStorage.getItem('mlock_token');
    if (existingToken) {
      router.replace('/dashboard');
      return;
    }
    setCheckingSession(false);
  }, [router]);

  useEffect(() => {
    if (checkingSession) return;
    // Initialise invisible reCAPTCHA once the container is mounted
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(
        auth,
        'recaptcha-container',
        { size: 'invisible' }
      );
    }
    return () => {
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = undefined as unknown as RecaptchaVerifier;
      }
    };
  }, [checkingSession]);

  const setupRecaptcha = () => {
    // Already initialised in useEffect — nothing to do here
  };

  const handleSendOtp = async () => {
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    try {
      setupRecaptcha();
      const phoneNumber = `+91${digits}`;
      const result = await signInWithPhoneNumber(auth, phoneNumber, window.recaptchaVerifier);
      setConfirmation(result);
      setStep('otp');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send OTP';
      if (msg.includes('invalid-api-key') || msg.includes('placeholder')) {
        setError('Firebase is not configured yet. This will work once real credentials are added.');
      } else {
        setError('Failed to send OTP. Please try again.');
      }
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = undefined as unknown as RecaptchaVerifier;
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError('');
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    if (!confirmation) return;
    setLoading(true);
    try {
      const result = await confirmation.confirm(otp);
      const idToken = await result.user.getIdToken();
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.mlock.in';
      const loginRes = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      if (!loginRes.ok) {
        throw new Error('Failed to create MLock session');
      }
      const loginData = await loginRes.json() as { data: { sessionToken: string; user: { userId: string } } };
      localStorage.setItem('mlock_token', loginData.data.sessionToken);
      localStorage.setItem('mlock_uid', loginData.data.user.userId);
      router.push('/dashboard');
    } catch (err) {
      setError('Invalid OTP. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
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

        {step === 'phone' ? (
          <>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', color: 'var(--black)', marginBottom: '8px', letterSpacing: '-0.3px' }}>Sign in to MLock</h1>
            <p style={{ fontSize: '14px', color: 'var(--gray)', marginBottom: '28px', lineHeight: 1.5 }}>Enter your mobile number. We will send you a one-time password.</p>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--black)', marginBottom: '8px', letterSpacing: '0.02em' }}>Mobile number</label>
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid rgba(0,0,0,0.12)', borderRadius: '10px', overflow: 'hidden', background: '#fff', transition: 'border-color 0.2s' }}>
                <div style={{ padding: '12px 14px', borderRight: '1px solid rgba(0,0,0,0.08)', fontSize: '14px', color: 'var(--gray)', fontWeight: 500, background: 'var(--gray-light)', whiteSpace: 'nowrap' }}>
                  🇮🇳 +91
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()}
                  style={{ flex: 1, padding: '12px 14px', border: 'none', outline: 'none', fontSize: '15px', color: 'var(--black)', background: 'transparent', fontFamily: 'var(--font-sans)' }}
                />
              </div>
            </div>

            {error && (
              <div style={{ fontSize: '13px', color: '#e5484d', background: 'rgba(229,72,77,0.06)', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', lineHeight: 1.5 }}>
                {error}
              </div>
            )}

            <button
              onClick={handleSendOtp}
              disabled={loading}
              style={{ width: '100%', padding: '13px', background: loading ? 'rgba(0,113,227,0.6)' : 'var(--blue)', color: '#fff', border: 'none', borderRadius: '980px', fontSize: '15px', fontWeight: 500, cursor: loading ? 'not-allowed' : 'pointer', transition: 'background 0.2s', fontFamily: 'var(--font-sans)' }}
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>

            <div id="recaptcha-container" ref={recaptchaContainerRef} />
          </>
        ) : (
          <>
            <button
              onClick={() => { setStep('phone'); setOtp(''); setError(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: 'var(--gray)', marginBottom: '20px', padding: 0, fontFamily: 'var(--font-sans)' }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Change number
            </button>

            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', color: 'var(--black)', marginBottom: '8px', letterSpacing: '-0.3px' }}>Enter OTP</h1>
            <p style={{ fontSize: '14px', color: 'var(--gray)', marginBottom: '28px', lineHeight: 1.5 }}>
              We sent a 6-digit code to <strong style={{ color: 'var(--black)' }}>+91 {phone}</strong>
            </p>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--black)', marginBottom: '8px', letterSpacing: '0.02em' }}>One-time password</label>
              <input
                type="tel"
                inputMode="numeric"
                placeholder="• • • • • •"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(e) => e.key === 'Enter' && handleVerifyOtp()}
                style={{ width: '100%', padding: '14px 16px', border: '1px solid rgba(0,0,0,0.12)', borderRadius: '10px', fontSize: '22px', letterSpacing: '0.3em', textAlign: 'center', outline: 'none', color: 'var(--black)', background: '#fff', fontFamily: 'var(--font-sans)' }}
                autoFocus
              />
            </div>

            {error && (
              <div style={{ fontSize: '13px', color: '#e5484d', background: 'rgba(229,72,77,0.06)', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', lineHeight: 1.5 }}>
                {error}
              </div>
            )}

            <button
              onClick={handleVerifyOtp}
              disabled={loading || otp.length !== 6}
              style={{ width: '100%', padding: '13px', background: loading || otp.length !== 6 ? 'rgba(0,113,227,0.5)' : 'var(--blue)', color: '#fff', border: 'none', borderRadius: '980px', fontSize: '15px', fontWeight: 500, cursor: loading || otp.length !== 6 ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
          </>
        )}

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
