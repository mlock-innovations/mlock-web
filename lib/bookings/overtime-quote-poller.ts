import type { OvertimeQuoteOutcome } from '@/lib/money-flow/overtime/fetch-overtime-quote';
import { overtimeQuoteReaction } from './quote-reaction';
import type { OvertimeQuoteReaction } from './quote-reaction';

export interface OvertimeQuotePollerOptions {
  /** Asks the server what is owed for overtime right now. Must not throw. */
  readonly fetchQuote: () => Promise<OvertimeQuoteOutcome>;
  /** The amount the sheet is showing at this moment. */
  readonly getShownAmountPaise: () => number;
  /** True while a payment is running: the amount must not move under the person's finger. */
  readonly isPaused: () => boolean;
  /** Called only when the sheet has to change: a new amount, or close. */
  readonly onReaction: (reaction: Exclude<OvertimeQuoteReaction, { readonly kind: 'keep' }>) => void;
  readonly intervalMs: number;
}

/**
 * Keeps the Pay Overtime sheet honest while it is open. Overtime grows every minute, so every few seconds this
 * asks the server what is owed now and tells the sheet when the amount has changed. It never asks while a
 * payment is running, never has two questions waiting at once, and ignores an answer that arrives after a
 * payment started or after it was stopped. Returns the function that stops it.
 */
export function startOvertimeQuotePolling(options: OvertimeQuotePollerOptions): () => void {
  let stopped = false;
  let asking = false;

  const ask = async (): Promise<void> => {
    if (stopped || asking || options.isPaused()) return;
    asking = true;
    try {
      const outcome = await options.fetchQuote();
      if (stopped || options.isPaused()) return;
      const reaction = overtimeQuoteReaction(options.getShownAmountPaise(), outcome);
      if (reaction.kind !== 'keep') options.onReaction(reaction);
    } catch {
      // fetchQuote promises not to throw; if it ever does, the sheet just keeps its last amount.
      return;
    } finally {
      asking = false;
    }
  };

  const timer = setInterval(() => {
    void ask();
  }, options.intervalMs);

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
