/** Everything a screen needs to know about one failed request. */
export interface FailureInfo {
  /** The backend's error code, or a made-up one when the request never reached it. */
  code: string;
  /** A sentence safe to show a person. Never a raw browser or HTTP string. */
  message: string;
  /** The HTTP status, or null when the request never got an answer. */
  status: number | null;
  /** True when there was no answer at all: offline, timeout, server not reachable. */
  isNetwork: boolean;
  /** True when the session is no longer valid and the person has to sign in again. */
  isAuth: boolean;
}

export const ERROR_CODES = {
  NETWORK: 'NETWORK_UNAVAILABLE',
  TIMEOUT: 'REQUEST_TIMEOUT',
  UNKNOWN: 'UNKNOWN_ERROR',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
} as const;

const TRANSPORT_MESSAGES = {
  network: "You're not connected to the internet. Check your connection and try again.",
  timeout: 'The server took too long to respond. Your connection may be slow — please try again.',
} as const;

// Backend codes whose own message is accurate but not written for a person. A Map, so that a code
// such as "constructor" can never match something built into JavaScript.
const CODE_MESSAGES: ReadonlyMap<string, string> = new Map([
  ['INTERNAL_ERROR', 'Something went wrong on our end. Please try again in a moment.'],
  ['UNAUTHORIZED', 'Your session has expired. Please sign in again.'],
  ['FORBIDDEN', "You don't have access to this."],
  ['VALIDATION_ERROR', 'Some details were not accepted. Please check and try again.'],
]);

const AUTH_CODES: ReadonlySet<string> = new Set(['UNAUTHORIZED', 'TOKEN_EXPIRED', 'INVALID_TOKEN']);

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/** Used only when the answer carried no usable message of its own, for example a 502 page from a proxy. */
function messageForStatus(status: number): string {
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 403) return "You don't have access to this. If you think that's wrong, contact support.";
  if (status === 404) return "We couldn't find this. It may have been removed or already completed.";
  if (status === 408) return 'The request timed out. Please try again.';
  if (status === 429) return "You've made too many attempts. Please wait a minute and try again.";
  if (status === 503) return 'MLock is temporarily unavailable, usually for a short update. Please try again in a few minutes.';
  if (status >= 500) return "Something went wrong on our end — this isn't your fault. Please try again in a moment.";
  if (status >= 400) return "That request couldn't be completed. Please check the details and try again.";
  return 'Something went wrong. Please try again.';
}

/** The first specific form message the backend gave, such as "Enter a valid mobile number". */
function firstFieldMessage(details: unknown): string | null {
  const fieldErrors = asRecord(asRecord(details)?.['fieldErrors']);
  if (!fieldErrors) return null;
  for (const messages of Object.values(fieldErrors)) {
    if (!Array.isArray(messages)) continue;
    for (const message of messages) {
      if (typeof message === 'string' && message.trim() !== '') return message;
    }
  }
  return null;
}

/**
 * Explains an answer that arrived with a failure status. The backend replies in one shape,
 *   { success: false, error: { code, message, details } },
 * but a proxy can answer with a web page instead, so every part is checked before it is trusted.
 */
export function describeResponseFailure(status: number, body: unknown): FailureInfo {
  const envelope = asRecord(asRecord(body)?.['error']);
  const rawCode = envelope?.['code'];
  const code = typeof rawCode === 'string' && rawCode !== '' ? rawCode : ERROR_CODES.UNKNOWN;
  const rawMessage = envelope?.['message'];
  const serverMessage = typeof rawMessage === 'string' ? rawMessage.trim() : '';

  const message = firstFieldMessage(envelope?.['details']) ?? CODE_MESSAGES.get(code) ?? (serverMessage !== '' ? serverMessage : messageForStatus(status));

  return { code, message, status, isNetwork: false, isAuth: status === 401 || AUTH_CODES.has(code) };
}

/** Explains a request that never got an answer. */
export function describeTransportFailure(kind: 'network' | 'timeout'): FailureInfo {
  return {
    code: kind === 'timeout' ? ERROR_CODES.TIMEOUT : ERROR_CODES.NETWORK,
    message: TRANSPORT_MESSAGES[kind],
    status: null,
    isNetwork: true,
    isAuth: false,
  };
}

/** Explains a good (2xx) answer that was not the JSON we expected, for example a page injected by a proxy. */
export function describeInvalidResponse(status: number): FailureInfo {
  return {
    code: ERROR_CODES.INVALID_RESPONSE,
    message: messageForStatus(status),
    status,
    isNetwork: false,
    isAuth: false,
  };
}
