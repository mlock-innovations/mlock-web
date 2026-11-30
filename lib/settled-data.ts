export interface SettledState<T> {
  readonly data: T | undefined;
  readonly isFetching: boolean;
  readonly isError: boolean;
}

/**
 * The answer of a query, but only while it can be trusted: not while a new answer is being fetched, and not
 * when the latest attempt failed. Otherwise null. Use it wherever an old answer could lead to a wrong decision,
 * such as a wallet balance deciding whether a person may continue.
 */
export function settledData<T>(state: SettledState<T>): T | null {
  if (state.isFetching || state.isError || state.data === undefined) return null;
  return state.data;
}
