/** How long the page waits between questions to the server while the payment is not yet confirmed. */
export const CONFIRM_POLL_MS = 3000;
/** The most answers (good or bad) it collects, which is about 90 seconds. Long enough for a slow webhook, short enough not to hang forever. */
export const CONFIRM_MAX_POLLS = 30;

export type ConfirmedPhase = 'settling' | 'settled' | 'stalled';

/** Only a booking the server calls active or completed is confirmed. */
export function isSettledStatus(status: string | null | undefined): boolean {
  return status === 'active' || status === 'completed';
}

/**
 * What the top of the page says. "Stalled" is deliberately not a failure: the payment may still arrive, so the page
 * only says it is taking longer than usual.
 */
export function confirmedPhase(status: string | null | undefined, windowElapsed: boolean): ConfirmedPhase {
  if (isSettledStatus(status)) return 'settled';
  return windowElapsed ? 'stalled' : 'settling';
}

/** Milliseconds until the next question to the server, or false to stop asking. */
export function confirmedPollMs(status: string | null | undefined, answers: number): number | false {
  if (isSettledStatus(status)) return false;
  if (answers >= CONFIRM_MAX_POLLS) return false;
  return CONFIRM_POLL_MS;
}
