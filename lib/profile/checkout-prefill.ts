import type { Api } from '@/lib/create-api';
import { isRecord } from '@/lib/money-flow/read-helpers';
import type { ApiEnvelope } from '@/lib/money-flow/types';
import type { CheckoutPrefill } from '@/lib/payments/checkout-types';

/** Text with its stray spaces removed, or null when there is nothing left (or it was not text at all). */
function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * What the Razorpay window is told about the person, so they do not retype it on every payment: their name,
 * email and phone number from the profile. Prefill is only a convenience, so an answer we cannot read, or a
 * field that is missing, blank or not text, is simply left out. It never throws.
 */
export function parseCheckoutPrefill(data: unknown): CheckoutPrefill {
  const user = isRecord(data) ? data['user'] : null;
  if (!isRecord(user)) return {};
  const name = cleanText(user['fullName']);
  const email = cleanText(user['email']);
  const contact = cleanText(user['phoneNumber']);
  return {
    ...(name === null ? {} : { name }),
    ...(email === null ? {} : { email }),
    ...(contact === null ? {} : { contact }),
  };
}

/** Asks the server for the signed-in person's profile and reads the prefill from it. A failed request throws. */
export async function fetchCheckoutPrefill(api: Pick<Api, 'get'>, token: string): Promise<CheckoutPrefill> {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/auth/me', token);
  return parseCheckoutPrefill(response?.data);
}
