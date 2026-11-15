'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Api } from '@/lib/create-api';
import { sendEmailCode, verifyEmailCode } from './api';
import { sendFailureOutcome, verifyFailureOutcome } from './outcomes';
import type { FailureOutcome } from './outcomes';
import { DEFAULT_RESEND_SECONDS } from './parse';

/** The length of the code the server emails. */
export const CODE_LENGTH = 6;

export type VerifyPhase = 'intro' | 'code' | 'done';

export interface EmailVerification {
  readonly phase: VerifyPhase;
  /** What is typed so far: digits only, at most six. */
  readonly code: string;
  /** What went wrong last, or null. A null message means the screen uses its own sentence. */
  readonly problem: FailureOutcome | null;
  /** 'recently-sent' when the server said a code was sent a moment ago. */
  readonly note: 'recently-sent' | null;
  /** Seconds until another code may be asked for; 0 when allowed. */
  readonly secondsLeft: number;
  readonly sending: boolean;
  readonly verifying: boolean;
  /** Emails a code. Used for both "Send code" and "Resend code"; does nothing while it must wait. */
  readonly sendCode: () => Promise<void>;
  /** Takes what was typed; checks the code by itself on the last digit. */
  readonly changeCode: (text: string) => Promise<void>;
}

export interface UseEmailVerificationInput {
  readonly api: Pick<Api, 'post'>;
  readonly token: string;
  /** Called once the email is confirmed (by a right code, or because it already was). */
  readonly onVerified: () => void;
}

/** The email verification flow: sending a code, the resend wait, and checking what is typed. */
export function useEmailVerification({ api, token, onVerified }: UseEmailVerificationInput): EmailVerification {
  const [phase, setPhase] = useState<VerifyPhase>('intro');
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<FailureOutcome | null>(null);
  const [note, setNote] = useState<'recently-sent' | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // Locks that change instantly, so two quick taps cannot both get through.
  const sendingRef = useRef(false);
  const verifyingRef = useRef(false);
  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;

  const waiting = secondsLeft > 0;
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(() => setSecondsLeft((left) => Math.max(0, left - 1)), 1000);
    return () => clearInterval(timer);
  }, [waiting]);

  const sendCode = useCallback(async (): Promise<void> => {
    if (sendingRef.current || verifyingRef.current || waiting) return;
    sendingRef.current = true;
    setSending(true);
    setProblem(null);
    setNote(null);
    try {
      const result = await sendEmailCode(api, token);
      setCode('');
      setPhase('code');
      setSecondsLeft(result.retryAfterSeconds);
    } catch (error: unknown) {
      const outcome = sendFailureOutcome(error);
      if (outcome.kind === 'cooldown') {
        setPhase('code');
        setNote('recently-sent');
        setSecondsLeft(DEFAULT_RESEND_SECONDS);
      } else if (outcome.kind === 'already-verified') {
        setPhase('done');
        onVerifiedRef.current();
      } else {
        setProblem(outcome);
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [api, token, waiting]);

  const changeCode = useCallback(
    async (text: string): Promise<void> => {
      const digits = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
      setCode(digits);
      setProblem(null);
      if (digits.length < CODE_LENGTH || verifyingRef.current) return;
      verifyingRef.current = true;
      setVerifying(true);
      try {
        await verifyEmailCode(api, token, digits);
        setPhase('done');
        onVerifiedRef.current();
      } catch (error: unknown) {
        setCode('');
        const outcome = verifyFailureOutcome(error);
        setProblem(outcome);
        // A dead code makes "a code was sent a moment ago" untrue, so that note goes too.
        if (outcome.kind === 'request-new') setNote(null);
      } finally {
        verifyingRef.current = false;
        setVerifying(false);
      }
    },
    [api, token],
  );

  return { phase, code, problem, note, secondsLeft, sending, verifying, sendCode, changeCode };
}
