import { invalidResponse, isRecord, readNullableText } from '@/lib/money-flow/read-helpers';

/** The wait before another code may be asked for, used when the server does not say. */
export const DEFAULT_RESEND_SECONDS = 60;

const MAX_RESEND_SECONDS = 3600;

export interface EmailProfile {
  readonly email: string | null;
  readonly verified: boolean;
}

export interface SendCodeResult {
  readonly retryAfterSeconds: number;
}

/** Reads the email address and whether it is verified from the user the server returns. */
export function parseEmailProfile(user: unknown): EmailProfile {
  if (!isRecord(user)) throw invalidResponse();
  return {
    email: readNullableText(user.email),
    verified: user.emailVerified === true,
  };
}

/**
 * Reads how long to wait before asking for another code.
 * It never throws: by the time this runs the email has already been sent,
 * so an unreadable answer falls back to the usual wait instead of showing an error.
 */
export function parseSendCodeResult(data: unknown): SendCodeResult {
  const seconds = isRecord(data) ? data.retryAfterSeconds : undefined;
  const usable =
    typeof seconds === 'number' && Number.isInteger(seconds) && seconds >= 1 && seconds <= MAX_RESEND_SECONDS;
  return { retryAfterSeconds: usable ? seconds : DEFAULT_RESEND_SECONDS };
}
