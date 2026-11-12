/** What one stat chip on the Profile page shows. */
export type StatValue =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed' }
  | { readonly kind: 'ready'; readonly text: string };

/** The parts of a data request the rule needs; a TanStack Query result has all of them. */
export interface StatQuery<T> {
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly data: T | undefined;
}

/**
 * Same rule as the phone: loading wins, then any failure or missing answer is a dash, otherwise the value.
 * Zero is a real answer, so only `undefined` counts as missing. A failed refresh is a dash too, so money is
 * never shown quietly out of date.
 */
export function chipValue<T>(query: StatQuery<T>, format: (value: T) => string): StatValue {
  if (query.isLoading) return { kind: 'loading' };
  if (query.isError || query.data === undefined) return { kind: 'failed' };
  return { kind: 'ready', text: format(query.data) };
}
