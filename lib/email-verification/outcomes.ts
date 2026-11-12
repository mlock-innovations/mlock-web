import { ApiError } from '@/lib/api-error';

/**
 * What the screen should do after a failed request.
 * - cooldown: a code was sent a moment ago, so go to the code boxes
 * - already-verified: the email is already confirmed, so refresh and show the done view
 * - retry: a wrong code, so the person can type again
 * - request-new: the code is dead (expired or locked), so a new one is needed
 * - show: just show the message
 */
export type FailureKind = 'cooldown' | 'already-verified' | 'retry' | 'request-new' | 'show';

export interface FailureOutcome {
  readonly kind: FailureKind;
  /** The server's own sentence, or null when the screen should use its own dictionary sentence. */
  readonly message: string | null;
}

function outcomeFor(error: unknown, kinds: ReadonlyMap<string, FailureKind>): FailureOutcome {
  if (!(error instanceof ApiError)) return { kind: 'show', message: null };
  return { kind: kinds.get(error.code) ?? 'show', message: error.message };
}

const SEND_KINDS: ReadonlyMap<string, FailureKind> = new Map<string, FailureKind>([
  ['EMAIL_CODE_COOLDOWN', 'cooldown'],
  ['EMAIL_ALREADY_VERIFIED', 'already-verified'],
]);

const VERIFY_KINDS: ReadonlyMap<string, FailureKind> = new Map<string, FailureKind>([
  ['EMAIL_CODE_INVALID', 'retry'],
  ['EMAIL_CODE_EXPIRED', 'request-new'],
  ['EMAIL_CODE_LOCKED', 'request-new'],
]);

/** Decides what to do when asking for a code fails. */
export function sendFailureOutcome(error: unknown): FailureOutcome {
  return outcomeFor(error, SEND_KINDS);
}

/** Decides what to do when checking a code fails. */
export function verifyFailureOutcome(error: unknown): FailureOutcome {
  return outcomeFor(error, VERIFY_KINDS);
}
