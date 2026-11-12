import type { Check } from '../money-flow/booking-gates/booking-gate';

export interface CheckQueryState {
  readonly data: boolean | undefined;
  readonly isFetching: boolean;
  readonly isError: boolean;
}

/**
 * Turns a yes/no question to the server into "yes", "no" or "unknown". The answer only counts while it is
 * settled: while the question is being asked again, or if the last attempt failed, it is "unknown", so an old
 * answer is never trusted over a fresh one.
 */
export function toCheck(state: CheckQueryState): Check {
  if (state.isFetching || state.isError || state.data === undefined) return 'unknown';
  return state.data ? 'yes' : 'no';
}
