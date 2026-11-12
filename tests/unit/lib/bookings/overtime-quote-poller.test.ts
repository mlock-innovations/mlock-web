import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startOvertimeQuotePolling } from '@/lib/bookings/overtime-quote-poller';
import type { OvertimeQuoteReaction } from '@/lib/bookings/quote-reaction';
import type { OvertimeQuoteOutcome } from '@/lib/money-flow/overtime/fetch-overtime-quote';

const EVERY = 10_000;

function setup() {
  const state = { shown: 2600, paused: false };
  const fetchQuote = vi.fn<() => Promise<OvertimeQuoteOutcome>>();
  const onReaction = vi.fn<(reaction: OvertimeQuoteReaction) => void>();
  const stop = startOvertimeQuotePolling({
    fetchQuote,
    getShownAmountPaise: () => state.shown,
    isPaused: () => state.paused,
    onReaction,
    intervalMs: EVERY,
  });
  return { state, fetchQuote, onReaction, stop };
}

/** An answer the test releases by hand, to control exactly when it arrives. */
function waiting() {
  let release: (outcome: OvertimeQuoteOutcome) => void = () => undefined;
  const promise = new Promise<OvertimeQuoteOutcome>((resolve) => {
    release = resolve;
  });
  return { promise, release: (outcome: OvertimeQuoteOutcome) => release(outcome) };
}

describe('startOvertimeQuotePolling', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not ask before the first interval has passed', async () => {
    const { fetchQuote } = setup();
    await vi.advanceTimersByTimeAsync(EVERY - 1);
    expect(fetchQuote).not.toHaveBeenCalled();
  });

  it('asks once every interval', async () => {
    const { fetchQuote } = setup();
    fetchQuote.mockResolvedValue({ kind: 'quote', amountPaise: 2600 });
    await vi.advanceTimersByTimeAsync(EVERY * 3);
    expect(fetchQuote).toHaveBeenCalledTimes(3);
  });

  it('tells the sheet about a different amount', async () => {
    const { fetchQuote, onReaction } = setup();
    fetchQuote.mockResolvedValue({ kind: 'quote', amountPaise: 2800 });
    await vi.advanceTimersByTimeAsync(EVERY);
    expect(onReaction).toHaveBeenCalledTimes(1);
    expect(onReaction).toHaveBeenCalledWith({ kind: 'update', amountPaise: 2800 });
  });

  it('says nothing when the amount has not moved, or when the server could not be asked', async () => {
    const { fetchQuote, onReaction } = setup();
    fetchQuote.mockResolvedValueOnce({ kind: 'quote', amountPaise: 2600 }).mockResolvedValueOnce({ kind: 'unavailable' });
    await vi.advanceTimersByTimeAsync(EVERY * 2);
    expect(fetchQuote).toHaveBeenCalledTimes(2);
    expect(onReaction).not.toHaveBeenCalled();
  });

  it('tells the sheet to close when nothing is owed any more', async () => {
    const { fetchQuote, onReaction } = setup();
    fetchQuote.mockResolvedValue({ kind: 'quote', amountPaise: 0 });
    await vi.advanceTimersByTimeAsync(EVERY);
    expect(onReaction).toHaveBeenCalledWith({ kind: 'close' });
  });

  it('compares with the amount the sheet shows at that moment', async () => {
    const { state, fetchQuote, onReaction } = setup();
    state.shown = 2800;
    fetchQuote.mockResolvedValue({ kind: 'quote', amountPaise: 2800 });
    await vi.advanceTimersByTimeAsync(EVERY);
    expect(onReaction).not.toHaveBeenCalled();
  });

  it('does not ask while a payment is running', async () => {
    const { state, fetchQuote } = setup();
    state.paused = true;
    await vi.advanceTimersByTimeAsync(EVERY * 2);
    expect(fetchQuote).not.toHaveBeenCalled();
  });

  it('does not start a second question while the first is still waiting', async () => {
    const { fetchQuote } = setup();
    fetchQuote.mockReturnValue(waiting().promise);
    await vi.advanceTimersByTimeAsync(EVERY * 3);
    expect(fetchQuote).toHaveBeenCalledTimes(1);
  });

  it('ignores an answer that arrives after a payment has started', async () => {
    const { state, fetchQuote, onReaction } = setup();
    const answer = waiting();
    fetchQuote.mockReturnValue(answer.promise);
    await vi.advanceTimersByTimeAsync(EVERY);
    state.paused = true;
    answer.release({ kind: 'quote', amountPaise: 2800 });
    await vi.advanceTimersByTimeAsync(0);
    expect(onReaction).not.toHaveBeenCalled();
  });

  it('stops asking after stop, and ignores an answer that is still on its way', async () => {
    const { fetchQuote, onReaction, stop } = setup();
    const answer = waiting();
    fetchQuote.mockReturnValue(answer.promise);
    await vi.advanceTimersByTimeAsync(EVERY);
    stop();
    answer.release({ kind: 'quote', amountPaise: 2800 });
    await vi.advanceTimersByTimeAsync(EVERY * 3);
    expect(onReaction).not.toHaveBeenCalled();
    expect(fetchQuote).toHaveBeenCalledTimes(1);
  });
});
