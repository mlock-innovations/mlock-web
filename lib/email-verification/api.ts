import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '@/lib/money-flow/types';
import { isRecord } from '@/lib/money-flow/read-helpers';
import { parseEmailProfile, parseSendCodeResult } from './parse';
import type { EmailProfile, SendCodeResult } from './parse';

/** The email on the signed-in user's profile and whether it is verified. Throws if the answer cannot be read. */
export async function fetchEmailProfile(api: Pick<Api, 'get'>, token: string): Promise<EmailProfile> {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/auth/me', token);
  const data = response?.data;
  return parseEmailProfile(isRecord(data) ? data.user : undefined);
}

/** Emails a 6-digit code to the profile's email. A failed request is thrown, for the screen to deal with. */
export async function sendEmailCode(api: Pick<Api, 'post'>, token: string): Promise<SendCodeResult> {
  const response = await api.post<ApiEnvelope<unknown>>('/api/v1/users/me/email/send-code', {}, token);
  return parseSendCodeResult(response?.data);
}

/** Checks the 6-digit code. Finishes quietly when it is right; a failed request is thrown. */
export async function verifyEmailCode(api: Pick<Api, 'post'>, token: string, code: string): Promise<void> {
  await api.post('/api/v1/users/me/email/verify', { code }, token);
}
